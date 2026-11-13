import { useCallback } from 'react';

import { countOpenTickets, fetchContractPayments, fetchRecentEvents, type ActiveContract } from '@/features/contracts/api';
import { isOverdue, nextPaymentDate } from '@/features/contracts/payments';
import { daysBetween, toISODate, today } from '@/lib/dates';
import { useFocusQuery } from '@/lib/useFocusQuery';

const RECENT_EVENTS = 3;

// Estado del alquiler: próximo pago, atrasos, tickets abiertos y últimos eventos de la bitácora
export function useTenantHome(contract: ActiveContract) {
  const fetcher = useCallback(async () => {
    const [payments, events, openTickets] = await Promise.all([
      fetchContractPayments(contract.id),
      fetchRecentEvents(contract.id, RECENT_EVENTS),
      countOpenTickets(contract.id),
    ]);
    const now = today();
    const todayISO = toISODate(now);
    const nextDate = nextPaymentDate(contract, payments, now);

    return {
      hasOverdue: payments.some((payment) => isOverdue(payment, todayISO)),
      nextPayment: nextDate ? { date: nextDate, daysLeft: daysBetween(now, nextDate) } : null,
      openTickets,
      events,
    };
  }, [contract]);

  return useFocusQuery(fetcher);
}
