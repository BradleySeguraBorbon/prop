import { supabase } from '@/lib/supabase';
import type { Enums } from '@/types/database';

/**
 * Cuenta con ese correo exacto y ese rol, o null. find_user_by_email solo
 * devuelve datos básicos y solo de gestores o inquilinos (ver docs/database.md).
 */
export async function findUserByEmail(email: string, role: Enums<'user_role'>) {
  const { data, error } = await supabase.rpc('find_user_by_email', { p_email: email, p_role: role });
  if (error) throw error;
  return data[0] ?? null;
}

export type FoundUser = NonNullable<Awaited<ReturnType<typeof findUserByEmail>>>;
