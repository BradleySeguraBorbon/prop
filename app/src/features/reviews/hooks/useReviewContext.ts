import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchReviewContext } from '../api';

// Contrato y reseñas visibles; se refresca al volver, por si la otra parte ya envió la suya
export function useReviewContext(contractId: string) {
  const fetcher = useCallback(() => fetchReviewContext(contractId), [contractId]);
  return useFocusQuery(fetcher);
}
