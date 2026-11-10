import { apiFetch } from '@/lib/api';

/**
 * Dirección sugerida para unas coordenadas (GET /geocode/reverse), o null si no hay una en
 * Costa Rica. Es la del objeto de OpenStreetMap más cercano, así que puede no ser exacta:
 * el formulario solo la usa como punto de partida editable.
 */
export async function fetchSuggestedAddress(latitude: number, longitude: number): Promise<string | null> {
  const { place } = await apiFetch<{ place: { address: string } | null }>('/geocode/reverse', {
    query: { lat: latitude, lng: longitude },
  });
  return place?.address || null;
}
