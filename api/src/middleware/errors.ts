import type { ErrorRequestHandler, RequestHandler } from 'express';

/**
 * Mismo contrato que los errores de la base: un código en MAYÚSCULAS y sus datos
 * en `details` (JSON como texto). La app los traduce con `translateError`.
 */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    readonly detail?: Record<string, unknown>,
  ) {
    super(code);
  }
}

type DbError = { message: string; details?: string | null };

/**
 * Convierte el error de una función de la base (código en MAYÚSCULAS en `message`, datos
 * en `details`) en un ApiError con el mismo código. Cualquier otro error sigue siendo un 500.
 */
export function fromDbError(error: DbError, status = 400): Error {
  if (!/^[A-Z_]+$/.test(error.message)) {
    return new Error(error.message);
  }
  let detail: Record<string, unknown> | undefined;
  try {
    detail = error.details ? JSON.parse(error.details) : undefined;
  } catch {
    // details sin JSON: se responde solo con el código
  }
  return new ApiError(error.message, status, detail);
}

export const notFound: RequestHandler = () => {
  throw new ApiError('NOT_FOUND', 404);
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    res.status(error.status).json({ code: error.code, details: error.detail ? JSON.stringify(error.detail) : null });
    return;
  }

  // JSON mal formado en el body
  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({ code: 'VALIDATION_FAILED', details: null });
    return;
  }

  console.error(error);
  res.status(500).json({ code: 'INTERNAL', details: null });
};
