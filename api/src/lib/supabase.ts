import { createClient } from '@supabase/supabase-js';

import { env } from '../env.js';
import { ApiError } from '../middleware/errors.js';

const serverAuth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

/**
 * Cliente compartido solo para verificar tokens. Reutilizarlo mantiene en caché
 * las claves públicas (JWKS) del proyecto entre peticiones.
 */
export const supabaseAuth = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, { auth: serverAuth });

/**
 * Cliente de una petición, con el JWT del usuario: RLS aplica igual que desde la app.
 * Nunca se usa la secret key (service_role) en rutas con usuario; ver docs/api.md.
 */
export function supabaseForRequest(jwt: string) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    auth: serverAuth,
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
}

/**
 * Cliente con la secret key (service_role), que ignora RLS. Solo para el webhook de la
 * pasarela, donde no hay usuario; nunca en rutas con usuario.
 */
export function supabaseAdmin() {
  if (!env.SUPABASE_SECRET_KEY) {
    throw new ApiError('PAYMENT_GATEWAY_UNAVAILABLE', 503);
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: serverAuth });
}

export type RequestSupabase = ReturnType<typeof supabaseForRequest>;
