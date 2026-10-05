import { File } from 'expo-file-system';

import { supabase } from '@/lib/supabase';
import type { Enums } from '@/types/database';

/**
 * Tickets de un contrato con lo que necesita su lista. Pueden verlos el inquilino,
 * el dueño y los gestores con `tickets` (RLS). Las fotos que cuenta la tarjeta son
 * las del reporte (sin update_id), no las de las respuestas.
 */
export async function fetchContractTicketsScreen(contractId: string) {
  const [contract, tickets, canManage, isActive] = await Promise.all([
    supabase
      .from('contracts')
      .select(
        'id, status, tenant_id, property:properties(id, title, owner_id, owner:users(name, last_name)), tenant:users(name, last_name)',
      )
      .eq('id', contractId)
      .maybeSingle(),
    supabase
      .from('tickets')
      .select(
        'id, number, title, description, category, priority, status, scheduled_for, resolved_at, created_at, assignee_id, assignee:users!tickets_assignee_id_fkey(name, last_name), attachments:ticket_attachments(update_id)',
      )
      .eq('contract_id', contractId),
    supabase.rpc('has_contract_property_permission', { p_contract_id: contractId, p_permission: 'tickets' }),
    supabase.rpc('is_contract_active', { p_contract_id: contractId }),
  ]);

  if (contract.error) throw contract.error;
  if (tickets.error) throw tickets.error;
  if (canManage.error) throw canManage.error;
  if (isActive.error) throw isActive.error;
  if (!contract.data || !contract.data.property) return null;

  return {
    contract: { ...contract.data, property: contract.data.property },
    tickets: tickets.data.map(({ attachments, ...ticket }) => ({
      ...ticket,
      photoCount: attachments.filter((attachment) => attachment.update_id === null).length,
    })),
    /** Dueño o gestor con `tickets` (no el inquilino) */
    canManage: canManage.data,
    /** Plan vigente: sin él nadie escribe */
    isActive: isActive.data,
  };
}

export type TicketsScreenData = NonNullable<Awaited<ReturnType<typeof fetchContractTicketsScreen>>>;
export type Ticket = TicketsScreenData['tickets'][number];

const BUCKET = 'ticket-attachments';
/** Las URLs firmadas del bucket privado duran una hora; la pantalla se refresca antes al volver a ella */
const SIGNED_URL_SECONDS = 60 * 60;

/**
 * Un ticket con su reportante, su responsable, las fotos (con URL firmada) y las
 * actualizaciones en orden cronológico. También dice qué puede hacer quien mira:
 * `canManage` (dueño o gestor con `tickets`), `canAssign` (además, `contrato`:
 * dueño y coadministrador) y si hay plan vigente.
 */
export async function fetchTicketDetail(contractId: string, ticketId: string) {
  const [contract, ticket, canManage, canAssign, isActive] = await Promise.all([
    supabase
      .from('contracts')
      .select('id, status, tenant_id, property:properties(id, title, owner:users(name, last_name)), tenant:users(name, last_name)')
      .eq('id', contractId)
      .maybeSingle(),
    supabase
      .from('tickets')
      .select(
        `id, number, title, description, category, priority, status, scheduled_for, resolved_at, created_at,
        reporter_id, assignee_id,
        reporter:users!tickets_reporter_id_fkey(name, last_name),
        assignee:users!tickets_assignee_id_fkey(name, last_name),
        attachments:ticket_attachments(id, update_id, storage_path, sort_order, created_at),
        updates:ticket_updates(id, author_id, body, new_status, scheduled_for, created_at, author:users(name, last_name))`,
      )
      .eq('id', ticketId)
      .eq('contract_id', contractId)
      .maybeSingle(),
    supabase.rpc('has_contract_property_permission', { p_contract_id: contractId, p_permission: 'tickets' }),
    supabase.rpc('has_contract_property_permission', { p_contract_id: contractId, p_permission: 'contrato' }),
    supabase.rpc('is_contract_active', { p_contract_id: contractId }),
  ]);

  if (contract.error) throw contract.error;
  if (ticket.error) throw ticket.error;
  if (canManage.error) throw canManage.error;
  if (canAssign.error) throw canAssign.error;
  if (isActive.error) throw isActive.error;
  if (!contract.data || !contract.data.property || !ticket.data) return null;

  const { attachments, updates, ...rest } = ticket.data;
  const urls = await signedPhotoUrls(attachments.map((attachment) => attachment.storage_path));
  const photos = [...attachments]
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
    .map((attachment) => ({ id: attachment.id, updateId: attachment.update_id, url: urls.get(attachment.storage_path) ?? null }));

  return {
    contract: { ...contract.data, property: contract.data.property },
    ticket: {
      ...rest,
      /** Fotos del reporte (sin actualización) */
      photos: photos.filter((photo) => photo.updateId === null),
      updates: [...updates]
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((update) => ({ ...update, photos: photos.filter((photo) => photo.updateId === update.id) })),
    },
    canManage: canManage.data,
    canAssign: canManage.data && canAssign.data,
    isActive: isActive.data,
  };
}

export type TicketDetail = NonNullable<Awaited<ReturnType<typeof fetchTicketDetail>>>;
export type TicketUpdate = TicketDetail['ticket']['updates'][number];
export type TicketPhoto = TicketDetail['ticket']['photos'][number];

/** URLs firmadas por ruta del bucket; una ruta que falla queda sin URL */
async function signedPhotoUrls(paths: string[]): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
  if (error) throw error;
  return new Map(
    data.flatMap((item) => (item.path && item.signedUrl ? [[item.path, item.signedUrl] as [string, string]] : [])),
  );
}

/**
 * Sube fotos locales (ya comprimidas) a ticket-attachments/{ticket_id}/ y registra
 * sus filas: del reporte (`updateId` null) o de una actualización. `startOrder`
 * continúa el orden de las que ya tiene el ticket.
 */
export async function uploadTicketPhotos(ticketId: string, uris: string[], updateId: string | null, startOrder = 0) {
  if (uris.length === 0) return;
  const paths = await Promise.all(
    uris.map(async (uri) => {
      const path = `${ticketId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
      const bytes = await new File(uri).arrayBuffer();
      const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg' });
      if (error) throw error;
      return path;
    }),
  );
  const { error } = await supabase.from('ticket_attachments').insert(
    paths.map((path, index) => ({ ticket_id: ticketId, update_id: updateId, storage_path: path, sort_order: startOrder + index })),
  );
  if (error) throw error;
}

export type TicketFields = {
  title: string;
  category: Enums<'ticket_category'>;
  /** El inquilino no la envía al editar: solo la elige al crear */
  priority?: Enums<'ticket_priority'>;
  description: string | null;
};

/** Crea el ticket (el responsable lo pone la base: el gestor predeterminado) y sube sus fotos; devuelve su id */
export async function createTicket(contractId: string, fields: TicketFields, photoUris: string[]): Promise<string> {
  const { data, error } = await supabase
    .from('tickets')
    .insert({ contract_id: contractId, ...fields })
    .select('id')
    .single();
  if (error) throw error;
  await uploadTicketPhotos(data.id, photoUris, null);
  return data.id;
}

/** Edita los datos del ticket y agrega fotos al reporte (las anteriores no se borran: RLS no lo permite) */
export async function updateTicket(ticketId: string, fields: TicketFields, photoUris: string[], photoCount: number) {
  const { error } = await supabase
    .from('tickets')
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq('id', ticketId);
  if (error) throw error;
  await uploadTicketPhotos(ticketId, photoUris, null, photoCount);
}

/** Posibles responsables: gestores activos con `tickets` en la propiedad (solo para quien gestiona tickets) */
export async function fetchAssignees(contractId: string) {
  const { data, error } = await supabase.rpc('ticket_assignees', { p_contract_id: contractId });
  if (error) throw error;
  return data;
}

export type TicketProgress = {
  /** undefined: no cambia; null: sin responsable */
  assigneeId?: string | null;
  newStatus: Enums<'ticket_status'> | null;
  scheduledFor: string | null;
  body: string | null;
};

/**
 * Publica un avance o una respuesta. El responsable cambia con un update del ticket
 * (queda en la bitácora); el estado y la fecha solo cambian con una fila de
 * ticket_updates, que un trigger aplica al ticket. Las fotos van con esa fila.
 */
export async function postTicketProgress(ticketId: string, progress: TicketProgress, photoUris: string[]) {
  if (progress.assigneeId !== undefined) {
    const { error } = await supabase
      .from('tickets')
      .update({ assignee_id: progress.assigneeId, updated_at: new Date().toISOString() })
      .eq('id', ticketId);
    if (error) throw error;
  }

  const { newStatus, scheduledFor, body } = progress;
  if (!newStatus && !scheduledFor && !body) return;

  const { data, error } = await supabase
    .from('ticket_updates')
    .insert({ ticket_id: ticketId, new_status: newStatus, scheduled_for: scheduledFor, body })
    .select('id')
    .single();
  if (error) throw error;
  await uploadTicketPhotos(ticketId, photoUris, data.id);
}
