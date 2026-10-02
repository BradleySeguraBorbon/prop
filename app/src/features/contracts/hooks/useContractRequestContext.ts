import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchContractRequestContext } from '../api';

// Datos de la pantalla de nueva solicitud: la propiedad y si se puede enviar una
export function useContractRequestContext(propertyId: string) {
  const fetcher = useCallback(() => fetchContractRequestContext(propertyId), [propertyId]);
  return useFocusQuery(fetcher);
}
