import { supabase } from '@/lib/supabase';

/**
 * Catálogo de divisiones territoriales (tabla admin_divisions, ver docs/test-data.md).
 * Hoy solo se publica en Costa Rica; el formulario ya trabaja por país y nivel.
 */
export const DEFAULT_COUNTRY = 'CR';

/** Niveles del formulario por país: en Costa Rica, provincia, cantón y distrito */
export const COUNTRY_LEVELS = { CR: 3 } as const;

export type CountryCode = keyof typeof COUNTRY_LEVELS;

/** Nombre del país tal como se guarda en locations.country (dato de la dirección, no texto de UI) */
export const COUNTRY_NAMES: Record<CountryCode, string> = { CR: 'Costa Rica' };

export type Division = { id: string; name: string };

// El catálogo casi no cambia: lo ya consultado se reutiliza durante la sesión
const cache = new Map<string, Promise<Division[]>>();

/** Hijos de una división, o el primer nivel del país si parentId es null */
export function fetchDivisions(country: CountryCode, parentId: string | null): Promise<Division[]> {
  const key = `${country}:${parentId ?? 'root'}`;
  const cached = cache.get(key);
  if (cached) return cached;

  let query = supabase.from('admin_divisions').select('id, name').eq('country_code', country).order('name');
  query = parentId ? query.eq('parent_id', parentId) : query.is('parent_id', null);

  const request = Promise.resolve(query).then(({ data, error }) => {
    if (error) throw error;
    return data;
  });
  // Un error no queda guardado: el siguiente intento vuelve a consultar
  request.catch(() => cache.delete(key));
  cache.set(key, request);
  return request;
}

/** Divisiones desde el primer nivel hasta la dada (para precargar el formulario) */
export async function fetchDivisionPath(divisionId: string): Promise<Division[]> {
  const path: Division[] = [];
  let current: string | null = divisionId;
  // Tope de niveles del esquema (check level between 1 and 5)
  for (let i = 0; current && i < 5; i++) {
    const result = await supabase.from('admin_divisions').select('id, name, parent_id').eq('id', current).single();
    if (result.error) throw result.error;
    const row: { id: string; name: string; parent_id: string | null } = result.data;
    path.unshift({ id: row.id, name: row.name });
    current = row.parent_id;
  }
  return path;
}
