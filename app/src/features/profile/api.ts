import { File } from 'expo-file-system';

import type { Profile } from '@/features/auth/types';
import { supabase } from '@/lib/supabase';

// ---------------------------------------------------------------------
// Métricas del perfil, según el rol
// ---------------------------------------------------------------------

export type ProfileStat = {
  key: 'properties' | 'activeContracts' | 'assignedProperties' | 'openTickets' | 'activeContract' | 'pastContracts';
  value: number;
};

async function count(query: PromiseLike<{ count: number | null; error: unknown }>) {
  const { count: total, error } = await query;
  if (error) throw error;
  return total ?? 0;
}

/**
 * Dos números por rol. Propietario: sus propiedades y contratos activos. Gestor: las
 * propiedades que tiene asignadas y los tickets abiertos a su cargo (de contratos
 * activos). Inquilino: su contrato activo y los anteriores.
 */
export async function fetchProfileStats(profile: Profile): Promise<ProfileStat[]> {
  const head = { count: 'exact', head: true } as const;

  if (profile.role === 'propietario') {
    const [properties, activeContracts] = await Promise.all([
      count(supabase.from('properties').select('id', head).eq('owner_id', profile.id)),
      count(
        supabase
          .from('contracts')
          .select('id, property:properties!inner(owner_id)', head)
          .eq('status', 'activo')
          .eq('property.owner_id', profile.id),
      ),
    ]);
    return [
      { key: 'properties', value: properties },
      { key: 'activeContracts', value: activeContracts },
    ];
  }

  if (profile.role === 'gestor') {
    const [assigned, openTickets] = await Promise.all([
      count(supabase.from('property_managers').select('id', head).eq('manager_id', profile.id).eq('status', 'activo')),
      count(
        supabase
          .from('tickets')
          .select('id, contract:contracts!inner(status)', head)
          .eq('assignee_id', profile.id)
          .neq('status', 'resuelto')
          .eq('contract.status', 'activo'),
      ),
    ]);
    return [
      { key: 'assignedProperties', value: assigned },
      { key: 'openTickets', value: openTickets },
    ];
  }

  const [active, past] = await Promise.all([
    count(supabase.from('contracts').select('id', head).eq('tenant_id', profile.id).eq('status', 'activo')),
    count(supabase.from('contracts').select('id', head).eq('tenant_id', profile.id).eq('status', 'finalizado')),
  ]);
  return [
    { key: 'activeContract', value: active },
    { key: 'pastContracts', value: past },
  ];
}

// ---------------------------------------------------------------------
// Editar perfil
// ---------------------------------------------------------------------

/** Solo lo que el usuario puede cambiar de su fila (grants por columna): nunca el rol */
export async function updateProfile(
  userId: string,
  fields: { name: string; last_name: string; phone: string; profile_photo?: string | null },
) {
  const { error } = await supabase.from('users').update(fields).eq('id', userId);
  if (error) throw error;
}

/**
 * Foto de perfil en el bucket público profile-photos/{user_id}/{archivo}. Cada foto
 * lleva un nombre nuevo, así la caché de las imágenes no muestra la anterior.
 */
const BUCKET = 'profile-photos';

export async function uploadProfilePhoto(userId: string, uri: string): Promise<string> {
  const path = `${userId}/${Date.now()}.jpg`;
  const bytes = await new File(uri).arrayBuffer();
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg' });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Borra la foto anterior a partir de su URL pública; un fallo no bloquea el guardado */
export async function removeProfilePhoto(url: string): Promise<void> {
  const marker = `/${BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return;
  await supabase.storage.from(BUCKET).remove([decodeURIComponent(url.slice(index + marker.length))]);
}
