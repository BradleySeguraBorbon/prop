import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchContractLogbook } from '../api';

// Todos los eventos del contrato, para la Bitácora; se refresca al volver a ella
export function useContractLogbook(contractId: string) {
  const fetcher = useCallback(() => fetchContractLogbook(contractId), [contractId]);
  return useFocusQuery(fetcher);
}
