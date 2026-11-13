import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchContractHistory } from '../api';

// Contratos finalizados del inquilino o de las propiedades del dueño y el gestor; se refresca al volver a la pantalla
export function useContractHistory(tenantId: string | undefined, propertyId: string | undefined) {
  const fetcher = useCallback(() => fetchContractHistory({ tenantId, propertyId }), [tenantId, propertyId]);
  return useFocusQuery(fetcher);
}
