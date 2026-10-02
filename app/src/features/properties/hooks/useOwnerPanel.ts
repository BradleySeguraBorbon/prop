import { useCallback } from 'react';

import { isOverdue } from '@/features/contracts/payments';
import { toISODate, today } from '@/lib/dates';
import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchOwnerPanel } from '../api';
import { countByProperty, toSummary } from '../summary';
import type { OwnerPanelItem, PropertyBadge } from '../types';

// Propiedades del dueño con su indicador, más las métricas del encabezado
export function useOwnerPanel(ownerId: string) {
  const fetcher = useCallback(async () => {
    const { properties, tickets, payments } = await fetchOwnerPanel(ownerId);
    const todayISO = toISODate(today());

    const openTickets = countByProperty(tickets);
    const overdue = new Set(
      payments.filter((payment) => isOverdue(payment, todayISO)).map((payment) => payment.contract.property_id),
    );

    const items = properties.map((property): OwnerPanelItem => {
      const ticketCount = openTickets.get(property.id) ?? 0;
      let badge: PropertyBadge = { kind: 'status', status: property.status };
      if (overdue.has(property.id)) badge = { kind: 'overdue' };
      else if (ticketCount > 0) badge = { kind: 'tickets', count: ticketCount };
      else if (property.status === 'ocupada') badge = { kind: 'upToDate' };

      return { ...toSummary(property), badge, contractId: property.contracts[0]?.id ?? null };
    });

    const stats = {
      total: properties.length,
      occupied: properties.filter((property) => property.status === 'ocupada').length,
      available: properties.filter((property) => property.status === 'publicada').length,
      // Suma de las rentas de los contratos activos
      monthlyIncome: properties.reduce(
        (sum, property) => sum + property.contracts.reduce((total, contract) => total + contract.monthly_amount, 0),
        0,
      ),
    };

    return { items, stats };
  }, [ownerId]);

  return useFocusQuery(fetcher);
}
