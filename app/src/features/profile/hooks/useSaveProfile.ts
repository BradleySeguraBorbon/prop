import { useState } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';
import { translateError } from '@/lib/errors';
import { toStoredPhone } from '@/lib/phone';

import { removeProfilePhoto, updateProfile, uploadProfilePhoto } from '../api';
import type { ProfileForm } from '../schemas';

/**
 * Guarda el perfil. Con una foto nueva (uri local), primero la sube; al guardar,
 * borra la anterior y relee el perfil para que toda la app lo vea al instante.
 */
export function useSaveProfile(onDone: () => void) {
  const { profile, refreshProfile } = useAuth();
  const [error, setError] = useState<string | null>(null);

  async function save(form: ProfileForm, newPhotoUri: string | null) {
    if (!profile) return;
    setError(null);
    try {
      const photoUrl = newPhotoUri ? await uploadProfilePhoto(profile.id, newPhotoUri) : undefined;
      await updateProfile(profile.id, {
        name: form.name,
        last_name: form.lastName,
        phone: toStoredPhone(form.phone),
        ...(photoUrl ? { profile_photo: photoUrl } : {}),
      });
      if (photoUrl && profile.profile_photo) {
        await removeProfilePhoto(profile.profile_photo).catch(() => undefined);
      }
      await refreshProfile();
      onDone();
    } catch (reason) {
      setError(translateError(reason));
    }
  }

  return { save, error };
}
