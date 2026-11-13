import * as Linking from 'expo-linking';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { supabase } from '@/lib/supabase';

import type { ForgotPasswordForm } from '../schemas';

/**
 * Pide el correo de recuperación. El enlace abre la app en `reset-password` (deep link
 * del esquema `prop`); esa dirección debe estar en los Redirect URLs de Supabase.
 * Supabase no revela si el correo existe, así que la pantalla tampoco.
 */
export function useForgotPassword() {
  const { t } = useTranslation(['auth', 'common']);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function sendLink({ email }: ForgotPasswordForm) {
    setError(null);
    const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: Linking.createURL('reset-password'),
    });

    if (authError) {
      if (authError.code === 'over_email_send_rate_limit' || authError.status === 429) {
        setError(t('auth:forgot.errors.rateLimited'));
      } else {
        setError(
          authError.name === 'AuthRetryableFetchError' ? t('common:errors.network') : t('common:errors.generic'),
        );
      }
      return;
    }

    setSentTo(email);
  }

  return { sendLink, error, sentTo };
}
