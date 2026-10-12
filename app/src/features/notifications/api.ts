import { supabase } from '@/lib/supabase';

/**
 * Notificaciones sin leer del usuario. RLS solo deja ver las propias y de los
 * últimos 7 días (después las borra un trabajo diario de la base).
 */
export async function countUnreadNotifications() {
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('is_read', false);

  if (error) throw error;
  return count ?? 0;
}

/**
 * Las notificaciones vigentes, la más reciente primero. Para las invitaciones a
 * gestionar trae además cuáles siguen pendientes, para mostrar Aceptar y Rechazar.
 */
export async function fetchNotifications() {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, type, code, data, title, body, is_read, related_type, related_id, created_at')
    .order('created_at', { ascending: false });

  if (error) throw error;

  const invitationIds = data
    .filter((notification) => notification.code === 'manager.invited' && notification.related_id)
    .map((notification) => notification.related_id as string);

  let pendingInvitations = new Set<string>();
  if (invitationIds.length > 0) {
    const invitations = await supabase
      .from('property_managers')
      .select('id')
      .in('id', invitationIds)
      .eq('status', 'pendiente');
    if (invitations.error) throw invitations.error;
    pendingInvitations = new Set(invitations.data.map((invitation) => invitation.id));
  }

  // Hora de la consulta: de ella salen "hace cuánto" y los grupos, sin leer el reloj al renderizar
  return { notifications: data, pendingInvitations, fetchedAt: Date.now() };
}

export type AppNotification = Awaited<ReturnType<typeof fetchNotifications>>['notifications'][number];

/** Solo se edita is_read (grant por columna) */
export async function markNotificationRead(id: string) {
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  if (error) throw error;
}

export async function markAllNotificationsRead() {
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('is_read', false);
  if (error) throw error;
}
