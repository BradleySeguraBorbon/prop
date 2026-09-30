import type { RequestHandler } from 'express';

import { supabaseAuth, supabaseForRequest, type RequestSupabase } from '../lib/supabase.js';
import { ApiError } from './errors.js';

export type AuthLocals = { userId: string; supabase: RequestSupabase };

/**
 * Exige el access token de la sesión de Supabase (la API no tiene autenticación propia).
 * getClaims lo verifica contra las claves públicas del proyecto; con ese mismo token
 * se crea el cliente de la petición.
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  if (scheme !== 'Bearer' || !token) {
    throw new ApiError('UNAUTHORIZED', 401);
  }

  const { data, error } = await supabaseAuth.auth.getClaims(token);
  if (error || !data?.claims.sub) {
    throw new ApiError('UNAUTHORIZED', 401);
  }

  res.locals.userId = data.claims.sub;
  res.locals.supabase = supabaseForRequest(token);
  next();
};
