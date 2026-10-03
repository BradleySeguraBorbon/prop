import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchTenantRequests } from '../api';

// Solicitudes de contrato pendientes del inquilino, para su inicio
export function useTenantRequests(tenantId: string) {
  const fetcher = useCallback(() => fetchTenantRequests(tenantId), [tenantId]);
  return useFocusQuery(fetcher);
}
