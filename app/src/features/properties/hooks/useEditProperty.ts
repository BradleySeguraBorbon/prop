import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { translateError } from '@/lib/errors';
import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchPropertyForEdit, updateProperty } from '../api';
import { fetchDivisionPath } from '../divisions';
import { EMPTY_PROPERTY_FORM, formatAmountInput, toLocationInput, toPropertyInput } from '../form';
import type { PropertyForm } from '../schemas';

/**
 * Carga la propiedad para el formulario (que toma los valores al montarse)
 * y guarda solo lo que cambió: la ubicación se crea de nuevo únicamente si cambió.
 */
export function useEditProperty(propertyId: string) {
  const { t } = useTranslation('properties');
  const [error, setError] = useState<string | null>(null);

  const fetcher = useCallback(async () => {
    const property = await fetchPropertyForEdit(propertyId);
    const divisionId = property.location?.admin_division_id;
    const path = divisionId ? await fetchDivisionPath(divisionId) : [];

    const defaultValues: PropertyForm = {
      photos: [...property.photos]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((photo) => ({ key: photo.id, uri: photo.url, remote: { id: photo.id, url: photo.url, sortOrder: photo.sort_order } })),
      title: property.title,
      description: property.description ?? '',
      type: property.type,
      capacity: property.capacity,
      monthlyPrice: formatAmountInput(property.monthly_price),
      divisions: EMPTY_PROPERTY_FORM.divisions.map((_, index) => path[index] ?? null),
      addressLine: property.location?.address_line ?? '',
      coordinate:
        property.location?.latitude != null && property.location.longitude != null
          ? { latitude: property.location.latitude, longitude: property.location.longitude }
          : null,
      published: property.status === 'publicada',
    };
    return { property, defaultValues };
  }, [propertyId]);

  const { data, error: loadError, refetch } = useFocusQuery(fetcher);

  async function submit(values: PropertyForm) {
    if (!data) return;
    const { property, defaultValues } = data;
    setError(null);

    const location = toLocationInput(values);
    const locationChanged =
      location.divisions.at(-1)?.id !== defaultValues.divisions.at(-1)?.id ||
      (location.addressLine ?? '') !== defaultValues.addressLine.trim() ||
      location.coordinate?.latitude !== defaultValues.coordinate?.latitude ||
      location.coordinate?.longitude !== defaultValues.coordinate?.longitude;

    // Con inquilino el estado no se toca; si no, el interruptor elige entre publicada y pausada
    const nextStatus = property.status === 'ocupada' ? property.status : values.published ? 'publicada' : 'pausada';
    const keptIds = new Set(values.photos.flatMap((photo) => (photo.remote ? [photo.remote.id] : [])));

    try {
      const { failedPhotos } = await updateProperty(propertyId, {
        input: toPropertyInput(values),
        location: locationChanged ? location : null,
        status: nextStatus !== property.status ? nextStatus : null,
        firstPublish: nextStatus === 'publicada' && !property.published_at,
        photos: values.photos,
        removedPhotos: property.photos.filter((photo) => !keptIds.has(photo.id)),
      });
      router.back();
      if (failedPhotos > 0) {
        Alert.alert(t('form.photosFailed.title'), t('form.photosFailed.message', { count: failedPhotos }));
      }
    } catch (reason) {
      setError(translateError(reason));
    }
  }

  return {
    defaultValues: data?.defaultValues ?? null,
    occupied: data?.property.status === 'ocupada',
    loadError,
    reload: refetch,
    submit,
    error,
  };
}
