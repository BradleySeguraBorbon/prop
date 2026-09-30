import { supabase } from '@/lib/supabase';

/**
 * Gestores de una propiedad, desde la vista del dueño.
 * Invitar y editar requieren plan activo (políticas restrictive); quitar, no.
 */

export type ManagerRole = 'mantenimiento' | 'coadministrador';

export const MANAGER_ROLES: ManagerRole[] = ['mantenimiento', 'coadministrador'];

/** Asignaciones de la propiedad (en todos los estados), con el correo de cada gestor */
export async function fetchPropertyManagers(propertyId: string) {
  const [property, assignments, active] = await Promise.all([
    supabase.from('properties').select('id, title, location:locations(locality, admin_area_2)').eq('id', propertyId).single(),
    supabase
      .from('property_managers')
      .select('id, manager_id, role_id, status, is_default, created_at, manager:users(name, last_name)')
      .eq('property_id', propertyId)
      .order('created_at'),
    supabase.rpc('is_property_active', { p_property_id: propertyId }),
  ]);

  if (property.error) throw property.error;
  if (assignments.error) throw assignments.error;
  if (active.error) throw active.error;

  const emails = await fetchEmails(assignments.data.map((assignment) => assignment.manager_id));
  return {
    property: property.data,
    isActive: active.data,
    assignments: assignments.data.map((assignment) => ({
      ...assignment,
      role_id: assignment.role_id as ManagerRole,
      email: emails.get(assignment.manager_id) ?? null,
    })),
  };
}

export type Assignment = Awaited<ReturnType<typeof fetchPropertyManagers>>['assignments'][number];

/** Correos visibles para el usuario (get_user_emails omite los que no puede ver) */
async function fetchEmails(userIds: string[]): Promise<Map<string, string>> {
  if (userIds.length === 0) return new Map();
  const { data, error } = await supabase.rpc('get_user_emails', { p_user_ids: userIds });
  if (error) throw error;
  return new Map(data.map((row) => [row.id, row.email]));
}

/** Cuenta de gestor con ese correo exacto, o null */
export async function findManagerByEmail(email: string) {
  const { data, error } = await supabase.rpc('find_user_by_email', { p_email: email, p_role: 'gestor' });
  if (error) throw error;
  return data[0] ?? null;
}

export type FoundManager = NonNullable<Awaited<ReturnType<typeof findManagerByEmail>>>;

/**
 * Invita a un gestor. Si ya tuvo una asignación (rechazada o revocada), se
 * reutiliza la fila, porque la base admite una sola por gestor y propiedad.
 */
export async function inviteManager(propertyId: string, managerId: string, role: ManagerRole, previousId?: string) {
  const { error } = previousId
    ? await supabase
        .from('property_managers')
        .update({ status: 'pendiente', role_id: role, is_default: false, responded_at: null })
        .eq('id', previousId)
    : await supabase.from('property_managers').insert({ property_id: propertyId, manager_id: managerId, role_id: role });
  if (error) throw error;
}

export async function updateManagerRole(assignmentId: string, role: ManagerRole) {
  const { error } = await supabase.from('property_managers').update({ role_id: role }).eq('id', assignmentId);
  if (error) throw error;
}

/**
 * Cambia quién recibe los tickets nuevos. La base admite un solo predeterminado
 * activo por propiedad: primero se quita el actual y luego se marca el nuevo.
 */
export async function setDefaultManager(propertyId: string, assignmentId: string, isDefault: boolean) {
  if (isDefault) {
    const { error } = await supabase
      .from('property_managers')
      .update({ is_default: false })
      .eq('property_id', propertyId)
      .eq('is_default', true)
      .neq('id', assignmentId);
    if (error) throw error;
  }
  const { error } = await supabase.from('property_managers').update({ is_default: isDefault }).eq('id', assignmentId);
  if (error) throw error;
}

/** Quita el acceso del gestor; siempre se permite, con o sin plan */
export async function removeManager(assignmentId: string) {
  const { error } = await supabase.from('property_managers').delete().eq('id', assignmentId);
  if (error) throw error;
}
