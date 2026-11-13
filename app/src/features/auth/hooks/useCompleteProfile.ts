import { useState } from 'react';

import { translateError } from '@/lib/errors';
import { toStoredPhone } from '@/lib/phone';
import { supabase } from '@/lib/supabase';

import { useAuth } from '../AuthProvider';
import type { ProfileForm } from '../schemas';

/**
 * Completa el perfil de una cuenta creada con Google (set_initial_role). Al refrescar el perfil,
 * role_selected pasa a true y los guards llevan al inicio del rol elegido.
 */
export function useCompleteProfile() {
  const { refreshProfile } = useAuth();
  const [error, setError] = useState<string | null>(null);

  async function completeProfile(form: ProfileForm) {
    setError(null);
    const { error: rpcError } = await supabase.rpc('set_initial_role', {
      p_role: form.role,
      p_name: form.name,
      p_last_name: form.lastName,
      p_phone: toStoredPhone(form.phone),
    });

    if (rpcError) {
      setError(translateError(rpcError));
      // Ya estaba completo (ej. desde otro dispositivo): el perfil al día lo saca de aquí
      if (rpcError.message === 'ROLE_ALREADY_SET') await refreshProfile();
      return;
    }

    await refreshProfile();
  }

  return { completeProfile, error };
}
