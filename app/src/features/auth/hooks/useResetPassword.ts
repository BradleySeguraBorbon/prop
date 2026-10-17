import type { AuthError } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { supabase } from '@/lib/supabase';

import { PASSWORD_MIN, type ResetPasswordForm } from '../schemas';

type LinkState = 'checking' | 'ready' | 'invalid';

// El código solo se canjea una vez. La pantalla puede montarse varias veces con el mismo enlace
// (efectos dobles en desarrollo, o enlace recibido con la app abierta), y cada montaje tendría
// su propio estado: el canje se comparte por código a nivel de módulo.
const exchanges = new Map<string, Promise<boolean>>();

function exchangeOnce(code: string) {
  let exchange = exchanges.get(code);
  if (!exchange) {
    exchange = supabase.auth.exchangeCodeForSession(code).then(({ error }) => !error);
    exchanges.set(code, exchange);
  }
  return exchange;
}

/**
 * Recuperar contraseña desde el enlace del correo. El código de un solo uso se canjea
 * por una sesión de recuperación (PKCE) y con ella se guarda la contraseña nueva; después
 * la sesión queda iniciada. `cancel` cierra esa sesión: quien abandona no queda dentro.
 */
export function useResetPassword(code: string | undefined) {
  const { t } = useTranslation(['auth', 'common']);
  const [result, setResult] = useState<Exclude<LinkState, 'checking'> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;

    let cancelled = false;
    exchangeOnce(code).then((ok) => {
      if (!cancelled) setResult(ok ? 'ready' : 'invalid');
    });
    return () => {
      cancelled = true;
    };
  }, [code]);

  // Sin código en el enlace no hay nada que canjear
  const state: LinkState = !code ? 'invalid' : (result ?? 'checking');

  function messageFor(authError: AuthError): string {
    if (authError.code === 'same_password') return t('auth:reset.errors.samePassword');
    if (authError.code === 'weak_password') return t('common:validation.passwordMin', { min: PASSWORD_MIN });
    return authError.name === 'AuthRetryableFetchError' ? t('common:errors.network') : t('common:errors.generic');
  }

  // Devuelve true si se guardó, para que la pantalla entre a la app
  async function save({ password }: ResetPasswordForm) {
    setError(null);
    const { error: authError } = await supabase.auth.updateUser({ password });
    if (authError) {
      setError(messageFor(authError));
      return false;
    }
    return true;
  }

  async function cancel() {
    await supabase.auth.signOut();
  }

  return { state, error, save, cancel };
}
