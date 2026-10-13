import type { AuthError } from '@supabase/supabase-js';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { supabase } from '@/lib/supabase';

import { PASSWORD_MIN, type ResetPasswordForm } from '../schemas';

type LinkState = 'checking' | 'ready' | 'invalid';

/**
 * Recuperar contraseña desde el enlace del correo. El código de un solo uso se canjea
 * por una sesión de recuperación (PKCE) y con ella se guarda la contraseña nueva; después
 * la sesión queda iniciada. `cancel` cierra esa sesión: quien abandona no queda dentro.
 */
export function useResetPassword(code: string | undefined) {
  const { t } = useTranslation(['auth', 'common']);
  const [result, setResult] = useState<Exclude<LinkState, 'checking'> | null>(null);
  const [error, setError] = useState<string | null>(null);
  // El código solo se canjea una vez: en desarrollo los efectos se ejecutan dos veces
  const exchanged = useRef(false);

  useEffect(() => {
    if (!code || exchanged.current) return;
    exchanged.current = true;

    supabase.auth.exchangeCodeForSession(code).then(({ error: authError }) => {
      setResult(authError ? 'invalid' : 'ready');
    });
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
