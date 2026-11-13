import { Router } from 'express';
import { z } from 'zod';

import { geocode, reverseGeocode } from '../lib/geocoding.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';

export const geocodeRouter = Router();

const searchQuery = z.object({
  q: z.string().trim().min(2).max(200),
});

const reverseQuery = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

/** Lugar → coordenadas. `place` es null si no hay coincidencias en Costa Rica */
geocodeRouter.get('/search', requireAuth, rateLimit(30, 60_000), validate('query', searchQuery), async (_req, res) => {
  const { q } = res.locals.query as z.infer<typeof searchQuery>;
  res.json({ place: await geocode(q) });
});

/** Coordenadas del pin → dirección para llenar el formulario. `place` es null fuera de Costa Rica */
geocodeRouter.get('/reverse', requireAuth, rateLimit(30, 60_000), validate('query', reverseQuery), async (_req, res) => {
  const { lat, lng } = res.locals.query as z.infer<typeof reverseQuery>;
  res.json({ place: await reverseGeocode(lat, lng) });
});
