import { useState } from 'react';

import { translateError } from '@/lib/errors';

import { setPropertyStatus } from '../api';

// Publicar o despublicar desde el detalle; onDone refresca la pantalla
export function usePublication(onDone: () => void) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function setPublished(propertyId: string, published: boolean, firstPublish: boolean) {
    setIsSaving(true);
    setError(null);
    try {
      await setPropertyStatus(propertyId, published ? 'publicada' : 'pausada', published && firstPublish);
      onDone();
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setIsSaving(false);
    }
  }

  return { setPublished, isSaving, error };
}
