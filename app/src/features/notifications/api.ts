import { supabase } from '@/lib/supabase';

/** Notificaciones sin leer del usuario (RLS solo deja ver las propias) */
export async function countUnreadNotifications() {
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('is_read', false);

  if (error) throw error;
  return count ?? 0;
}
