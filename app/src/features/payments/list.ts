import { isOverdue } from '@/features/contracts/payments';

import type { Payment } from './api';

/** Estado que se muestra: una cuota pendiente con la fecha vencida se ve como atrasada */
export type PaymentDisplayStatus = Payment['status'];

export function displayStatus(payment: Payment, todayISO: string): PaymentDisplayStatus {
  return isOverdue(payment, todayISO) ? 'atrasado' : payment.status;
}

/**
 * Cuotas que muestra la pantalla, la más reciente primero: las que ya vencieron
 * o vencen hoy, la próxima por vencer y, si esa ya está pagada (por adelantado),
 * también la próxima sin pagar, para que se pueda cobrar o marcar con tiempo.
 * El resto del futuro se ve en "Próximos" del contrato.
 */
export function visiblePayments(payments: Payment[], todayISO: string): Payment[] {
  const due = payments.filter((payment) => payment.due_date <= todayISO);
  const future = payments.filter((payment) => payment.due_date > todayISO).sort((a, b) => a.due_date.localeCompare(b.due_date));
  const nextUnpaidFuture = future.find((payment) => payment.status !== 'pagado');
  const upcoming = [...new Set([future[0], nextUnpaidFuture])].filter((payment): payment is Payment => !!payment);
  return [...upcoming, ...due].sort((a, b) => b.due_date.localeCompare(a.due_date));
}

/** Próxima cuota que el inquilino debe pagar o avisar: la más antigua sin pagar */
export function nextUnpaid(payments: Payment[]): Payment | null {
  return (
    payments.filter((payment) => payment.status !== 'pagado').sort((a, b) => a.due_date.localeCompare(b.due_date))[0] ??
    null
  );
}

export type OwnerFilter = 'all' | 'pending' | 'paid';

export function matchesOwnerFilter(status: PaymentDisplayStatus, filter: OwnerFilter): boolean {
  if (filter === 'paid') return status === 'pagado';
  if (filter === 'pending') return status !== 'pagado';
  return true;
}

export type TenantFilter = 'all' | 'thisYear' | 'lastYear';

export function matchesTenantFilter(payment: Payment, filter: TenantFilter, year: number): boolean {
  const paymentYear = Number(payment.billing_month.slice(0, 4));
  if (filter === 'thisYear') return paymentYear === year;
  if (filter === 'lastYear') return paymentYear === year - 1;
  return true;
}
