import type { MapBounds } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { supabase } from '@/lib/supabase';

import { zoneDivision, type AiSearchResponse, type SearchFilters } from './search';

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
      owner:users(name, last_name, phone, profile_photo)`,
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

// ---------------------------------------------------------------------
// Búsqueda
// ---------------------------------------------------------------------

type SearchParams = {
  filters: SearchFilters;
  /** Bordes visibles del mapa; en la lista no se usan */
  bounds?: MapBounds | null;
  limit?: number;
};

/** Propiedades publicadas que cumplen los filtros (función search_properties) */
export async function searchProperties({ filters, bounds, limit }: SearchParams) {
  // En el mapa mandan los bordes visibles; en la lista, la zona alrededor del lugar buscado con IA
  const box = bounds ?? filters.area?.bounds;
  const { data, error } = await supabase.rpc('search_properties', {
    p_division_id: zoneDivision(filters.zone)?.id,
    p_min_price: filters.minPrice ?? undefined,
    p_max_price: filters.maxPrice ?? undefined,
    p_types: filters.type ? [filters.type] : undefined,
    p_min_capacity: filters.minCapacity ?? undefined,
    p_north: box?.north,
    p_south: box?.south,
    p_east: box?.east,
    p_west: box?.west,
    p_limit: limit,
  });

  if (error) throw error;
  return { results: data, total: data[0]?.total_count ?? 0 };
}

export type SearchResult = Awaited<ReturnType<typeof searchProperties>>['results'][number];

/** La API interpreta un texto libre y devuelve los filtros; la búsqueda en sí sigue yendo a Supabase */
export function interpretSearch(text: string) {
  return apiFetch<AiSearchResponse>('/search/ai', { method: 'POST', body: { text } });
}

// ---------------------------------------------------------------------
// Guardados
// ---------------------------------------------------------------------

/** Ids de las propiedades que guardó el usuario (RLS: solo las propias) */
export async function fetchSavedIds(): Promise<string[]> {
  const { data, error } = await supabase.from('user_saved_properties').select('property_id');
  if (error) throw error;
  return data.map((row) => row.property_id);
}

/**
 * Propiedades guardadas, de la más reciente a la más antigua. Si una deja de
 * estar publicada, RLS la oculta: su fila sigue, pero sin propiedad, y se omite.
 */
export async function fetchSavedProperties() {
  const { data, error } = await supabase
    .from('user_saved_properties')
    .select(
      `created_at, property:properties(id, title, type, capacity, monthly_price, status,
      location:locations(locality), photos:property_photos(url, sort_order))`,
    )
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data.flatMap(({ property }) =>
    property && property.status === 'publicada'
      ? [
          {
            id: property.id,
            title: property.title,
            type: property.type,
            capacity: property.capacity,
            monthly_price: property.monthly_price,
            locality: property.location?.locality ?? null,
            photo_url: [...property.photos].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null,
          },
        ]
      : [],
  );
}

export type SavedProperty = Awaited<ReturnType<typeof fetchSavedProperties>>[number];

export async function saveProperty(userId: string, propertyId: string) {
  const { error } = await supabase.from('user_saved_properties').insert({ user_id: userId, property_id: propertyId });
  // Ya estaba guardada (unique): el resultado es el mismo
  if (error && error.code !== '23505') throw error;
}

export async function unsaveProperty(userId: string, propertyId: string) {
  const { error } = await supabase
    .from('user_saved_properties')
    .delete()
    .eq('user_id', userId)
    .eq('property_id', propertyId);
  if (error) throw error;
}
