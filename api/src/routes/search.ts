import { Router } from 'express';
import { z } from 'zod';

import { getAiProvider } from '../lib/ai/provider.js';
import { boundsAround, geocode, type Bounds, type Place } from '../lib/geocoding.js';
import { requireAuth, type AuthLocals } from '../middleware/auth.js';
import { fromDbError } from '../middleware/errors.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';

export const searchRouter = Router();

// Radio alrededor de un sitio de referencia ("cerca de la UNA")
const NEARBY_RADIUS_KM = 2;

const bodySchema = z.object({
  text: z.string().trim().min(2).max(300),
});

type Division = { id: string; name: string; level: number; parent_id: string | null };

let divisions: Division[] | null = null;

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** Catálogo de divisiones (unos cientos de filas, casi inmutable): se lee una vez */
async function loadDivisions(supabase: AuthLocals['supabase']): Promise<Division[]> {
  if (divisions) return divisions;
  const { data, error } = await supabase.from('admin_divisions').select('id, name, level, parent_id').range(0, 999);
  if (error) throw fromDbError(error);
  divisions = data;
  return data;
}

/** Si el lugar es una provincia, cantón o distrito, devuelve el de mayor nivel (más amplio) */
function findDivision(all: Division[], place: string): Division | undefined {
  const wanted = normalize(place);
  return all.filter((d) => normalize(d.name) === wanted).sort((a, b) => a.level - b.level)[0];
}

/** Divisiones desde la provincia hasta la dada, en el orden de los selectores de zona de la app */
function divisionPath(all: Division[], division: Division): { id: string; name: string }[] {
  const path: Division[] = [];
  for (let current: Division | undefined = division; current; current = all.find((d) => d.id === current?.parent_id)) {
    path.unshift(current);
  }
  return path.map(({ id, name }) => ({ id, name }));
}

/**
 * Búsqueda con IA: interpreta un texto libre y devuelve los filtros que la app pasa
 * a search_properties. La IA solo interpreta; la consulta la hace la app directo a Supabase.
 * Un lugar que es división administrativa filtra por `zone` (provincia, cantón, distrito); cualquier otro se
 * geocodifica y filtra por un cuadro de NEARBY_RADIUS_KM alrededor.
 */
searchRouter.post('/ai', requireAuth, rateLimit(10, 60_000), validate('body', bodySchema), async (_req, res) => {
  const { supabase } = res.locals as AuthLocals;
  const { text } = res.locals.body as z.infer<typeof bodySchema>;

  const intent = await getAiProvider().interpretSearch(text);

  let zone: { id: string; name: string }[] = [];
  let place: Place | undefined;
  let bounds: Bounds | undefined;
  let placeFound = true;

  if (intent.place) {
    const all = await loadDivisions(supabase);
    const division = findDivision(all, intent.place);
    if (division) {
      zone = divisionPath(all, division);
    } else {
      const found = await geocode(intent.place);
      if (found) {
        place = found;
        bounds = boundsAround(found.latitude, found.longitude, NEARBY_RADIUS_KM);
      } else {
        placeFound = false;
      }
    }
  }

  res.json({
    filters: {
      zone,
      types: intent.types,
      minPrice: intent.minPrice,
      maxPrice: intent.maxPrice,
      minCapacity: intent.minCapacity,
      bounds,
    },
    // Para mostrar "Cerca de …" y centrar el mapa
    place,
    // false: el texto mencionaba un lugar que no se encontró; la app lo avisa y busca sin él
    placeFound,
  });
});
