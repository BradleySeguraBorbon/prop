import { supabase } from '@/lib/supabase';

/**
 * Detalle público: una propiedad publicada con sus fotos, ubicación y dueño.
 * RLS deja ver las publicadas y el perfil de su dueño (catálogo público).
 */
export async function fetchPublicProperty(propertyId: string) {
  const { data, error } = await supabase
    .from('properties')
    .select(
      `id, owner_id, title, description, type, capacity, monthly_price, status,
      location:locations(locality, admin_area_1, admin_area_2, latitude, longitude),
      photos:property_photos(url, sort_order),
      owner:users(name, last_name, phone)`,
    )
    .eq('id', propertyId)
    .eq('status', 'publicada')
    .maybeSingle();

  if (error) throw error;
  return data;
}

export type PublicProperty = NonNullable<Awaited<ReturnType<typeof fetchPublicProperty>>>;

/** Correo del dueño, con la misma visibilidad que su teléfono (get_user_emails) */
export async function fetchOwnerEmail(ownerId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('get_user_emails', { p_user_ids: [ownerId] });
  if (error) throw error;
  return data[0]?.email ?? null;
}
