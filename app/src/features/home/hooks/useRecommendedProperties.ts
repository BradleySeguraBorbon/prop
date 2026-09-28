import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchRecommendedProperties } from '../api';

const RECOMMENDED_LIMIT = 6;

// Recomendados del inicio de quien busca; la búsqueda con IA llegará por la API
export function useRecommendedProperties() {
  const fetcher = useCallback(() => fetchRecommendedProperties(RECOMMENDED_LIMIT), []);
  return useFocusQuery(fetcher);
}
