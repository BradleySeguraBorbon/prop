import { useCallback } from 'react';

import { isOverdue } from '@/features/contracts/payments';
import { toISODate, today } from '@/lib/dates';
import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchOwnerHome } from '../api';
import type { PendingItem } from '../types';

// Métricas y pendientes del propietario: tickets abiertos por propiedad y pagos atrasados o por confirmar
export function useOwnerHome(ownerId: string) {
  const fetcher = useCallback(async () => {
    const { properties, tickets, payments } = await fetchOwnerHome(ownerId);
    const todayISO = toISODate(today());

    const stats = {
      total: properties.length,
      occupied: properties.filter((property) => property.status === 'ocupada').length,
      available: properties.filter((property) => property.status === 'publicada').length,
    };

    // Tickets agrupados por propiedad, en el orden en que aparece cada una
    const ticketsByProperty = new Map<string, { title: string; count: number }>();
    for (const { contract } of tickets) {
      const { id, title } = contract.property;
      const entry = ticketsByProperty.get(id) ?? { title, count: 0 };
      entry.count += 1;
      ticketsByProperty.set(id, entry);
    }

    const pending: PendingItem[] = [
      ...payments
        .filter((payment) => isOverdue(payment, todayISO))
        .map((payment): PendingItem => ({ kind: 'overduePayment', key: payment.id, property: payment.contract.property.title })),
      ...payments
        .filter((payment) => payment.status === 'por_confirmar')
        .map((payment): PendingItem => ({ kind: 'paymentToConfirm', key: payment.id, property: payment.contract.property.title })),
      ...[...ticketsByProperty].map(
        ([id, { title, count }]): PendingItem => ({ kind: 'openTickets', key: `tickets-${id}`, count, property: title }),
      ),
    ];

    return { stats, pending };
  }, [ownerId]);

  return useFocusQuery(fetcher);
}
