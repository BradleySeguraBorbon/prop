import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchContractPaymentsScreen } from '../api';

// Pagos del contrato; se refrescan al volver a la pantalla
export function usePaymentsScreen(contractId: string) {
  const fetcher = useCallback(() => fetchContractPaymentsScreen(contractId), [contractId]);
  return useFocusQuery(fetcher);
}
