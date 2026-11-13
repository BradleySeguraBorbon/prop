import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchContractTicketsScreen } from '../api';

// Tickets del contrato; se refrescan al volver a la pantalla
export function useTicketsScreen(contractId: string) {
  const fetcher = useCallback(() => fetchContractTicketsScreen(contractId), [contractId]);
  return useFocusQuery(fetcher);
}
