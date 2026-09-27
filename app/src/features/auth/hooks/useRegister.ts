import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { supabase } from '@/lib/supabase';

import { PASSWORD_MIN, type RegisterForm } from '../schemas';

const COUNTRY_CODE = '+506';

/**
 * Crea la cuenta. Nombre, apellido, rol y teléfono viajan en los metadatos y el
 * trigger handle_new_user crea con ellos la fila en public.users.
 * Con la confirmación de correo activa no hay sesión hasta confirmar: se devuelve
 * el correo al que se envió el enlace.
 */
export function useRegister() {
  const { t } = useTranslation(['auth', 'common']);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function register(form: RegisterForm) {
    setError(null);

    const { data, error: authError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          name: form.name,
          last_name: form.lastName,
          role: form.role,
          phone: COUNTRY_CODE + form.phone.replace(/\D/g, ''),
        },
      },
    });

    if (authError) {
      if (authError.code === 'user_already_exists' || authError.code === 'email_exists') {
        setError(t('auth:register.errors.emailTaken'));
      } else if (authError.code === 'weak_password') {
        setError(t('common:validation.passwordMin', { min: PASSWORD_MIN }));
      } else {
        setError(
          authError.name === 'AuthRetryableFetchError' ? t('common:errors.network') : t('common:errors.generic'),
        );
      }
      return;
    }

    // Con la confirmación de correo activa, Supabase no revela si el correo ya existe:
    // devuelve un usuario sin identidades en lugar de un error
    if (data.user && data.user.identities?.length === 0) {
      setError(t('auth:register.errors.emailTaken'));
      return;
    }

    setSentTo(form.email);
  }

  return { register, error, sentTo };
}
