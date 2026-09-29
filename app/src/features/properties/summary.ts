import { coverPhotoUrl, type PropertyStatus } from './api';
import type { PropertySummary } from './types';

type PropertyRow = {
  id: string;
  title: string;
  status: PropertyStatus;
  monthly_price: number;
  location: { locality: string | null; admin_area_2: string | null } | null;
  photos: { url: string; sort_order: number }[];
};

// Fila de la base → datos de la tarjeta
export function toSummary(property: PropertyRow): PropertySummary {
  return {
    id: property.id,
    title: property.title,
    status: property.status,
    monthlyPrice: property.monthly_price,
    place: property.location?.locality ?? property.location?.admin_area_2 ?? null,
    photoUrl: coverPhotoUrl(property.photos),
  };
}

/** Cantidad de elementos por propiedad, ej. tickets sin resolver */
export function countByProperty(rows: { contract: { property_id: string } }[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { contract } of rows) {
    counts.set(contract.property_id, (counts.get(contract.property_id) ?? 0) + 1);
  }
  return counts;
}

export function fullName(user: { name: string; last_name: string } | null): string {
  return user ? `${user.name} ${user.last_name}`.trim() : '';
}
