import type { MapBounds } from '@/components/ui';
import { supabase } from '@/lib/supabase';

import { zoneDivision, type SearchFilters } from './search';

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
  const { data, error } = await supabase.rpc('search_properties', {
    p_division_id: zoneDivision(filters.zone)?.id,
    p_min_price: filters.minPrice ?? undefined,
    p_max_price: filters.maxPrice ?? undefined,
    p_types: filters.type ? [filters.type] : undefined,
    p_min_capacity: filters.minCapacity ?? undefined,
    p_north: bounds?.north,
    p_south: bounds?.south,
    p_east: bounds?.east,
    p_west: bounds?.west,
    p_limit: limit,
  });

  if (error) throw error;
  return { results: data, total: data[0]?.total_count ?? 0 };
}

export type SearchResult = Awaited<ReturnType<typeof searchProperties>>['results'][number];
