import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchContractDetail } from '../api';

// Contrato con lo que alimenta su pantalla de gestión; se refresca al volver a ella
export function useContractDetail(contractId: string) {
  const fetcher = useCallback(() => fetchContractDetail(contractId), [contractId]);
  return useFocusQuery(fetcher);
}
