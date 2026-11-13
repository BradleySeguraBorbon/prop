import type { RequestHandler } from 'express';
import { z } from 'zod';

import { ApiError } from './errors.js';

type Source = 'body' | 'query' | 'params';

/**
 * Valida una parte de la petición con zod y deja el resultado en res.locals[source].
 * Los campos inválidos van en details como { fields: [...] }.
 */
export function validate(source: Source, schema: z.ZodType): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const fields = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
      throw new ApiError('VALIDATION_FAILED', 400, { fields });
    }
    res.locals[source] = result.data;
    next();
  };
}
