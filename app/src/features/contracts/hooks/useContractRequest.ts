import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchContractRequest } from '../api';

// Detalle de una solicitud de contrato, con lo que puede hacer quien mira
export function useContractRequest(requestId: string, userId: string) {
  const fetcher = useCallback(() => fetchContractRequest(requestId, userId), [requestId, userId]);
  return useFocusQuery(fetcher);
}
