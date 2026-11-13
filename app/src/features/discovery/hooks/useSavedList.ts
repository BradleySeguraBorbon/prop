import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchSavedProperties } from '../api';

// Propiedades guardadas; se actualiza al volver a la pestaña
export function useSavedList() {
  return useFocusQuery(fetchSavedProperties);
}
