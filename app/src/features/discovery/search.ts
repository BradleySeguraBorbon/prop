import type { MapBounds } from '@/components/ui';
import type { Division } from '@/features/properties/divisions';
import type { Enums } from '@/types/database';

export type PropertyType = Enums<'property_type'>;

export const PROPERTY_TYPES: PropertyType[] = ['cuarto', 'apartamento', 'casa'];

export type SearchView = 'list' | 'map';

/**
 * Filtros de la búsqueda, compartidos por la lista y el mapa. La zona guarda
 * una división por nivel (provincia, cantón, distrito); se filtra por la más específica.
 */
export type SearchFilters = {
  zone: (Division | null)[];
  minPrice: number | null;
  maxPrice: number | null;
  type: PropertyType | null;
  minCapacity: number | null;
};

export const EMPTY_FILTERS: SearchFilters = {
  zone: [null, null, null],
  minPrice: null,
  maxPrice: null,
  type: null,
  minCapacity: null,
};

/** División más específica elegida, o null si no hay zona */
export function zoneDivision(zone: SearchFilters['zone']): Division | null {
  return [...zone].reverse().find((division) => division !== null) ?? null;
}

export type FilterKey = 'zone' | 'price' | 'type' | 'capacity';

/** ¿El filtro tiene un valor elegido? Los chips activos se pintan de marca */
export function isFilterActive(filters: SearchFilters, key: FilterKey): boolean {
  switch (key) {
    case 'zone':
      return zoneDivision(filters.zone) !== null;
    case 'price':
      return filters.minPrice !== null || filters.maxPrice !== null;
    case 'type':
      return filters.type !== null;
    case 'capacity':
      return filters.minCapacity !== null;
  }
}

/** Bordes que contienen todos los puntos, con un margen para que no queden en el filo */
export function boundsAround(points: { latitude: number; longitude: number }[]): MapBounds | null {
  if (points.length === 0) return null;
  const latitudes = points.map((point) => point.latitude);
  const longitudes = points.map((point) => point.longitude);
  // Un solo punto (o todos iguales) necesita un margen mínimo para no acercar hasta las calles
  const margin = (span: number) => Math.max(span * 0.2, 0.02);
  const latMargin = margin(Math.max(...latitudes) - Math.min(...latitudes));
  const lngMargin = margin(Math.max(...longitudes) - Math.min(...longitudes));
  return {
    north: Math.max(...latitudes) + latMargin,
    south: Math.min(...latitudes) - latMargin,
    east: Math.max(...longitudes) + lngMargin,
    west: Math.min(...longitudes) - lngMargin,
  };
}

/** ¿Hay algún filtro elegido? */
export function hasActiveFilters(filters: SearchFilters): boolean {
  return (['zone', 'price', 'type', 'capacity'] as const).some((key) => isFilterActive(filters, key));
}
