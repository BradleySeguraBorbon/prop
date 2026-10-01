import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchOwnerEmail, fetchPublicProperty } from '../api';

// Detalle público: la propiedad, sus fotos en orden y el correo del dueño para contactarlo
export function usePublicProperty(propertyId: string) {
  const fetcher = useCallback(async () => {
    const property = await fetchPublicProperty(propertyId);
    if (!property) return null;

    return {
      property,
      photos: [...property.photos].sort((a, b) => a.sort_order - b.sort_order).map((photo) => photo.url),
      ownerEmail: await fetchOwnerEmail(property.owner_id),
    };
  }, [propertyId]);

  return useFocusQuery(fetcher);
}
