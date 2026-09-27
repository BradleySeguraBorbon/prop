import type { AuthError } from '@supabase/supabase-js';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { supabase } from '@/lib/supabase';

import type { LoginForm } from '../schemas';

// Inicia sesión; si sale bien, AuthProvider recibe la sesión y la navegación pasa sola a (tabs)
export function useLogin() {
  const { t } = useTranslation(['auth', 'common']);
  const [error, setError] = useState<string | null>(null);

  function messageFor(authError: AuthError): string {
    switch (authError.code) {
      case 'invalid_credentials':
        return t('auth:login.errors.invalidCredentials');
      case 'email_not_confirmed':
        return t('auth:login.errors.emailNotConfirmed');
      default:
        return authError.name === 'AuthRetryableFetchError' ? t('common:errors.network') : t('common:errors.generic');
    }
  }

  async function login({ email, password }: LoginForm) {
    setError(null);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) {
      setError(messageFor(authError));
    }
  }

  return { login, error };
}
