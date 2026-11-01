import type { RequestHandler } from 'express';

import type { AuthLocals } from './auth.js';
import { ApiError } from './errors.js';

/**
 * Límite por usuario en memoria (ventana fija). Protege la cuota gratuita del proveedor de IA,
 * que compartimos entre todos. Va después de requireAuth. Con varias instancias habría que
 * moverlo a un almacén compartido.
 */
export function rateLimit(max: number, windowMs: number): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (_req, res, next) => {
    const { userId } = res.locals as AuthLocals;
    const now = Date.now();

    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }

    const entry = hits.get(userId) ?? { count: 0, resetAt: now + windowMs };
    entry.count += 1;
    hits.set(userId, entry);

    if (entry.count > max) {
      throw new ApiError('RATE_LIMITED', 429, { retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000) });
    }
    next();
  };
}
