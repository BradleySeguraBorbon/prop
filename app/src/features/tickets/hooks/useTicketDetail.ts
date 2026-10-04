import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchTicketDetail } from '../api';

// Detalle del ticket; se refresca al volver a la pantalla (y renueva las URLs firmadas de las fotos)
export function useTicketDetail(contractId: string, ticketId: string) {
  const fetcher = useCallback(() => fetchTicketDetail(contractId, ticketId), [contractId, ticketId]);
  return useFocusQuery(fetcher);
}
