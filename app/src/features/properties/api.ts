import type { LatLng } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import type { Enums } from '@/types/database';

import { COUNTRY_NAMES, type CountryCode, type Division } from './divisions';
import { removePropertyPhotoFile, uploadPropertyPhoto } from './photos';
import type { FormPhoto } from './schemas';

export type PropertyStatus = Enums<'property_status'>;

/** Columnas de la tarjeta del panel: datos básicos, ubicación y fotos */
const PROPERTY_SUMMARY =
  'id, title, status, monthly_price, location:locations(locality, admin_area_2), photos:property_photos(url, sort_order)';

/** URL de la foto principal: la de menor sort_order */
export function coverPhotoUrl(photos: { url: string; sort_order: number }[]): string | null {
  return [...photos].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null;
}

/**
 * Panel del propietario. RLS ya limita tickets y pagos a sus propiedades;
 * las propiedades sí se filtran, porque las publicadas son visibles para todos.
 */
export async function fetchOwnerPanel(ownerId: string) {
  const [properties, tickets, payments] = await Promise.all([
    supabase
      .from('properties')
      .select(`${PROPERTY_SUMMARY}, contracts(id, monthly_amount)`)
      .eq('owner_id', ownerId)
      .eq('contracts.status', 'activo')
      .order('created_at', { ascending: false }),
    supabase
      .from('tickets')
      .select('id, contract:contracts!inner(property_id)')
      .eq('contract.status', 'activo')
      .neq('status', 'resuelto'),
    supabase
      .from('payments')
      .select('id, status, due_date, contract:contracts!inner(status, property_id)')
      .eq('contract.status', 'activo')
      .in('status', ['pendiente', 'atrasado']),
  ]);

  if (properties.error) throw properties.error;
  if (tickets.error) throw tickets.error;
  if (payments.error) throw payments.error;
  return { properties: properties.data, tickets: tickets.data, payments: payments.data };
}

/**
 * Panel del gestor: sus asignaciones activas y pendientes, con la propiedad y su dueño.
 * Las invitaciones pendientes traen además si la propiedad tiene un plan activo,
 * porque sin plan la base no deja responderlas.
 */
export async function fetchManagerPanel(managerId: string) {
  const [assignments, tickets] = await Promise.all([
    supabase
      .from('property_managers')
      .select(
        `id, status, role_id, created_at, property:properties(${PROPERTY_SUMMARY}, owner:users(name, last_name), contracts(id))`,
      )
      .eq('manager_id', managerId)
      .eq('property.contracts.status', 'activo')
      .in('status', ['activo', 'pendiente'])
      .order('created_at', { ascending: false }),
    supabase
      .from('tickets')
      .select('id, status, assignee_id, scheduled_for, contract:contracts!inner(property_id)')
      .eq('contract.status', 'activo')
      .neq('status', 'resuelto'),
  ]);

  if (assignments.error) throw assignments.error;
  if (tickets.error) throw tickets.error;

  const pending = assignments.data.filter((assignment) => assignment.status === 'pendiente');
  const activeByProperty = new Map<string, boolean>();
  await Promise.all(
    pending.map(async (assignment) => {
      const propertyId = assignment.property?.id;
      if (!propertyId) return;
      const { data, error } = await supabase.rpc('is_property_active', { p_property_id: propertyId });
      if (error) throw error;
      activeByProperty.set(propertyId, data);
    }),
  );

  return { assignments: assignments.data, tickets: tickets.data, activeByProperty };
}

// ---------------------------------------------------------------------
// Publicar y editar
// ---------------------------------------------------------------------

export type LocationInput = {
  country: CountryCode;
  /** Divisiones elegidas, de la más general a la más específica */
  divisions: Division[];
  addressLine: string | null;
  /** Punto elegido en el mapa, si se marcó */
  coordinate: LatLng | null;
};

export type PropertyInput = {
  title: string;
  description: string | null;
  type: Enums<'property_type'>;
  capacity: number;
  monthlyPrice: number;
};

/**
 * Crea la ubicación. La tabla no admite updates desde el cliente: al cambiar
 * la dirección se crea una fila nueva. Los campos de texto siguen el nivel
 * (admin_area_1 = nivel 1, …) y locality guarda la división más específica.
 */
async function insertLocation({ country, divisions, addressLine, coordinate }: LocationInput): Promise<string> {
  const names = divisions.map((division) => division.name);
  const { data, error } = await supabase
    .from('locations')
    .insert({
      country: COUNTRY_NAMES[country],
      admin_area_1: names[0] ?? null,
      admin_area_2: names[1] ?? null,
      admin_area_3: names[2] ?? null,
      locality: names.at(-1) ?? null,
      address_line: addressLine,
      formatted_address: [...names].reverse().join(', '),
      admin_division_id: divisions.at(-1)?.id ?? null,
      latitude: coordinate?.latitude ?? null,
      longitude: coordinate?.longitude ?? null,
    })
    .select('id')
    .single();

  if (error) throw error;
  return data.id;
}

/**
 * Guarda las fotos en el orden del formulario (la primera es la principal):
 * borra las quitadas, sube las nuevas y actualiza el orden de las demás.
 * Devuelve cuántas fotos nuevas no se pudieron subir; el resto se guarda igual.
 */
async function savePhotos(propertyId: string, photos: FormPhoto[], removed: { id: string; url: string }[]) {
  const removal = removed.length > 0 ? removePhotos(removed) : Promise.resolve();
  // Las nuevas se suben en paralelo; las ya guardadas conservan su URL
  const uploads = await Promise.allSettled(
    photos.map((photo) => (photo.remote ? Promise.resolve(photo.remote.url) : uploadPropertyPhoto(propertyId, photo.uri))),
  );

  let failed = 0;
  let sortOrder = 0;
  const inserts: { property_id: string; url: string; sort_order: number }[] = [];
  const reorders: { id: string; sort_order: number }[] = [];
  photos.forEach((photo, index) => {
    const upload = uploads[index];
    if (upload.status === 'rejected') {
      failed += 1;
      return;
    }
    if (!photo.remote) inserts.push({ property_id: propertyId, url: upload.value, sort_order: sortOrder });
    // Solo se actualizan las que cambiaron de posición
    else if (photo.remote.sortOrder !== sortOrder) reorders.push({ id: photo.remote.id, sort_order: sortOrder });
    sortOrder += 1;
  });

  await removal;
  const results = await Promise.all([
    inserts.length > 0 ? supabase.from('property_photos').insert(inserts) : null,
    ...reorders.map(({ id, sort_order }) => supabase.from('property_photos').update({ sort_order }).eq('id', id)),
  ]);
  const error = results.find((result) => result?.error)?.error;
  if (error) throw error;
  return failed;
}

async function removePhotos(removed: { id: string; url: string }[]) {
  const { error } = await supabase
    .from('property_photos')
    .delete()
    .in('id', removed.map((photo) => photo.id));
  if (error) throw error;
  await Promise.allSettled(removed.map((photo) => removePropertyPhotoFile(photo.url)));
}

/** Publica una propiedad nueva: queda visible en el catálogo al instante */
export async function createProperty(ownerId: string, input: PropertyInput, location: LocationInput, photos: FormPhoto[]) {
  const locationId = await insertLocation(location);
  const { data, error } = await supabase
    .from('properties')
    .insert({
      owner_id: ownerId,
      location_id: locationId,
      title: input.title,
      description: input.description,
      type: input.type,
      capacity: input.capacity,
      monthly_price: input.monthlyPrice,
      status: 'publicada',
      published_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (error) throw error;
  const failedPhotos = await savePhotos(data.id, photos, []);
  return { id: data.id, failedPhotos };
}

/** Datos para precargar el formulario de edición */
export async function fetchPropertyForEdit(propertyId: string) {
  const { data, error } = await supabase
    .from('properties')
    .select(
      'id, title, description, type, capacity, monthly_price, status, published_at, location:locations(address_line, admin_division_id, latitude, longitude), photos:property_photos(id, url, sort_order)',
    )
    .eq('id', propertyId)
    .single();

  if (error) throw error;
  return data;
}

type PropertyUpdate = {
  input: PropertyInput;
  /** Solo si cambió la dirección */
  location: LocationInput | null;
  /** Solo si cambia: publicada o pausada */
  status: PropertyStatus | null;
  /** Primera publicación: se registra la fecha */
  firstPublish: boolean;
  photos: FormPhoto[];
  removedPhotos: { id: string; url: string }[];
};

export async function updateProperty(propertyId: string, update: PropertyUpdate) {
  const locationId = update.location ? await insertLocation(update.location) : undefined;
  const { error } = await supabase
    .from('properties')
    .update({
      title: update.input.title,
      description: update.input.description,
      type: update.input.type,
      capacity: update.input.capacity,
      monthly_price: update.input.monthlyPrice,
      ...(locationId ? { location_id: locationId } : {}),
      ...(update.status ? { status: update.status } : {}),
      ...(update.firstPublish ? { published_at: new Date().toISOString() } : {}),
    })
    .eq('id', propertyId);

  if (error) throw error;
  return { failedPhotos: await savePhotos(propertyId, update.photos, update.removedPhotos) };
}

/** Publicar o despublicar desde el detalle, sin pasar por el formulario */
export async function setPropertyStatus(propertyId: string, status: 'publicada' | 'pausada', firstPublish: boolean) {
  const { error } = await supabase
    .from('properties')
    .update({ status, ...(firstPublish ? { published_at: new Date().toISOString() } : {}) })
    .eq('id', propertyId);
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Detalle de gestión
// ---------------------------------------------------------------------

/**
 * Propiedad con su contrato activo, sus gestores y los tickets sin resolver.
 * Los gestores solo los ve el dueño (RLS): para un gestor la lista trae su propia fila.
 * `canManage` (editar, publicar, administrar gestores) sale de has_property_permission,
 * no de comparar el dueño: si un subrol recibe ese permiso, la pantalla lo respeta sola.
 * `canContract` (permiso `contrato`) permite enviar y cancelar solicitudes de contrato;
 * la solicitud pendiente solo la trae RLS a quien tiene ese permiso.
 */
export async function fetchPropertyDetail(propertyId: string) {
  const [property, tickets, canManage, canContract] = await Promise.all([
    supabase
      .from('properties')
      .select(
        `id, owner_id, title, description, type, capacity, monthly_price, status, is_featured, published_at,
        location:locations(locality, admin_area_1, admin_area_2, latitude, longitude),
        photos:property_photos(url, sort_order),
        contracts(id, start_date, end_date, payment_day, tenant:users(name, last_name, profile_photo)),
        managers:property_managers(status, manager:users(name, last_name)),
        requests:contract_requests(id, created_at, tenant:users!contract_requests_tenant_id_fkey(name, last_name, profile_photo))`,
      )
      .eq('id', propertyId)
      .eq('contracts.status', 'activo')
      .in('managers.status', ['activo', 'pendiente'])
      .eq('requests.status', 'pendiente')
      .maybeSingle(),
    supabase
      .from('tickets')
      .select('id, contract:contracts!inner(property_id)', { count: 'exact', head: true })
      .eq('contract.property_id', propertyId)
      .eq('contract.status', 'activo')
      .neq('status', 'resuelto'),
    supabase.rpc('has_property_permission', { p_property_id: propertyId, p_permission: 'propiedad' }),
    supabase.rpc('has_property_permission', { p_property_id: propertyId, p_permission: 'contrato' }),
  ]);

  if (property.error) throw property.error;
  if (tickets.error) throw tickets.error;
  if (canManage.error) throw canManage.error;
  if (canContract.error) throw canContract.error;
  return {
    property: property.data,
    openTickets: tickets.count ?? 0,
    canManage: canManage.data,
    canContract: canContract.data,
  };
}

export type PropertyDetail = NonNullable<Awaited<ReturnType<typeof fetchPropertyDetail>>['property']>;

// ---------------------------------------------------------------------
// Invitaciones del gestor
// ---------------------------------------------------------------------

/** El gestor acepta o rechaza su invitación; el trigger de guardia solo le deja cambiar el estado */
export async function respondInvitation(assignmentId: string, status: 'activo' | 'rechazado') {
  const { error } = await supabase.from('property_managers').update({ status }).eq('id', assignmentId);
  if (error) throw error;
}
