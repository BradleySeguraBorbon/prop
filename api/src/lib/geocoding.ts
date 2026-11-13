import { ApiError } from '../middleware/errors.js';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
// La política de uso de Nominatim exige identificar la aplicación y no pasar de 1 petición por segundo
const USER_AGENT = 'Prop/1.0 (property rental app)';
const MIN_INTERVAL_MS = 1100;
const COUNTRY_CODE = 'cr';
const EARTH_RADIUS_KM = 6371;

export type Place = {
  name: string;
  latitude: number;
  longitude: number;
};

export type ReversePlace = {
  address: string;
  latitude: number;
  longitude: number;
};

export type Bounds = { north: number; south: number; east: number; west: number };

type NominatimResult = { lat: string; lon: string; display_name: string };

const cache = new Map<string, unknown>();
let queue: Promise<unknown> = Promise.resolve();

/** Encadena las peticiones con una pausa entre ellas, para respetar el límite de Nominatim */
function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.then(
    () => new Promise((resolve) => setTimeout(resolve, MIN_INTERVAL_MS)),
    () => new Promise((resolve) => setTimeout(resolve, MIN_INTERVAL_MS)),
  );
  return run;
}

async function request<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = `${NOMINATIM_URL}${path}?${new URLSearchParams({ format: 'jsonv2', ...params })}`;
  const cached = cache.get(url);
  if (cached) return cached as T;

  const data = await throttled(async () => {
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'es' },
      // Sin tope, un Nominatim lento deja colgada la petición y la app lo muestra como "sin conexión"
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new ApiError('GEOCODING_UNAVAILABLE', 503);
    return (await response.json()) as T;
  }).catch((error) => {
    throw error instanceof ApiError ? error : new ApiError('GEOCODING_UNAVAILABLE', 503);
  });

  cache.set(url, data);
  return data;
}

/** Busca un lugar de Costa Rica por nombre; null si no hay coincidencias */
export async function geocode(query: string): Promise<Place | null> {
  const results = await request<NominatimResult[]>('/search', {
    q: query,
    countrycodes: COUNTRY_CODE,
    limit: '1',
  });
  const [first] = results;
  if (!first) return null;
  return { name: first.display_name, latitude: Number(first.lat), longitude: Number(first.lon) };
}

/** Dirección de unas coordenadas; null si no hay una en Costa Rica */
export async function reverseGeocode(latitude: number, longitude: number): Promise<ReversePlace | null> {
  const result = await request<Partial<NominatimResult> & { error?: string; address?: { country_code?: string } }>(
    '/reverse',
    { lat: String(latitude), lon: String(longitude), zoom: '18' },
  );
  if (result.error || !result.display_name || result.address?.country_code !== COUNTRY_CODE) return null;
  return { address: shortAddress(result.display_name), latitude, longitude };
}

/** Sin el país ni el código postal, que el formulario ya no necesita: "Calle 9, Corazón de Jesús, Heredia" */
function shortAddress(displayName: string): string {
  return displayName
    .split(', ')
    .filter((part) => !/^\d+$/.test(part))
    .slice(0, -1)
    .join(', ');
}

/** Cuadro que rodea un punto a `radiusKm` en cada dirección, en el formato de search_properties */
export function boundsAround(latitude: number, longitude: number, radiusKm: number): Bounds {
  const latDelta = (radiusKm / EARTH_RADIUS_KM) * (180 / Math.PI);
  const lngDelta = latDelta / Math.cos((latitude * Math.PI) / 180);
  return {
    north: latitude + latDelta,
    south: latitude - latDelta,
    east: longitude + lngDelta,
    west: longitude - lngDelta,
  };
}
