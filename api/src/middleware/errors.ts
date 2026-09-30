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
