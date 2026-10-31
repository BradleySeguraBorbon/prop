import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { configureGoogle } from '@/lib/google';
import { supabase } from '@/lib/supabase';

/**
 * Inicia sesión con Google. Si es una cuenta nueva, el trigger crea su perfil con
 * role_selected = false y los guards llevan a completar el perfil.
 */
export function useGoogleSignIn() {
  const { t } = useTranslation('common');
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  async function signIn() {
    setError(null);
    setIsSigningIn(true);
    try {
      configureGoogle();
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      // Cerrar el selector no es un error
      if (isCancelledResponse(response)) return;

      const idToken = response.data.idToken;
      if (!idToken) {
        setError(t('errors.generic'));
        return;
      }

      const { error: authError } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken });
      if (authError) {
        setError(authError.name === 'AuthRetryableFetchError' ? t('errors.network') : t('errors.generic'));
      }
    } catch (reason) {
      if (isErrorWithCode(reason) && reason.code === statusCodes.IN_PROGRESS) return;
      setError(t('errors.generic'));
    } finally {
      setIsSigningIn(false);
    }
  }

  return { signIn, error, isSigningIn };
}
