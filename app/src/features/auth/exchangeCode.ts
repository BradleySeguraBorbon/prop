import { supabase } from '@/lib/supabase';

// El código de un enlace del correo solo se canjea una vez. La pantalla puede montarse varias veces
// con el mismo enlace (efectos dobles en desarrollo, o enlace recibido con la app abierta), y cada
// montaje tendría su propio estado: el canje se comparte por código a nivel de módulo.
const exchanges = new Map<string, Promise<boolean>>();

/** Canjea el código por una sesión (PKCE). Devuelve true si se pudo. */
export function exchangeOnce(code: string) {
  let exchange = exchanges.get(code);
  if (!exchange) {
    exchange = supabase.auth.exchangeCodeForSession(code).then(({ error }) => !error);
    exchanges.set(code, exchange);
  }
  return exchange;
}
