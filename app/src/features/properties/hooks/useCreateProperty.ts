import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { translateError } from '@/lib/errors';

import { createProperty } from '../api';
import { toLocationInput, toPropertyInput } from '../form';
import type { PropertyForm } from '../schemas';

// Publica la propiedad y abre su detalle; si alguna foto no subió, lo avisa
export function useCreateProperty(ownerId: string) {
  const { t } = useTranslation('properties');
  const [error, setError] = useState<string | null>(null);

  async function submit(values: PropertyForm) {
    setError(null);
    try {
      const { id, failedPhotos } = await createProperty(
        ownerId,
        toPropertyInput(values),
        toLocationInput(values),
        values.photos,
      );
      router.replace({ pathname: '/properties/[id]', params: { id } });
      if (failedPhotos > 0) {
        Alert.alert(t('form.photosFailed.title'), t('form.photosFailed.message', { count: failedPhotos }));
      }
    } catch (reason) {
      setError(translateError(reason));
    }
  }

  return { submit, error };
}
