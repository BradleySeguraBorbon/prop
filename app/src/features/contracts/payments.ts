import { monthKey, parseISODate, toISODate } from '@/lib/dates';

import type { ActiveContract, ContractPayment } from './api';

// Meses que ya no se cobran: pagados o con aviso del inquilino por confirmar
const COVERED_STATUSES: ContractPayment['status'][] = ['pagado', 'por_confirmar'];

/**
 * Un pago está atrasado si ya se marcó así o si sigue pendiente con la fecha
 * vencida: nada en la base lo pasa a 'atrasado' al vencer.
 */
export function isOverdue(payment: Pick<ContractPayment, 'status' | 'due_date'>, todayISO: string): boolean {
  return payment.status === 'atrasado' || (payment.status === 'pendiente' && payment.due_date < todayISO);
}

/**
 * Próxima fecha de cobro según el `payment_day` del contrato, sin depender
 * de que existan filas en `payments` (las genera la API, aún pendiente).
 * Salta los meses ya cubiertos. Devuelve null si el contrato termina antes.
 */
export function nextPaymentDate(
  contract: Pick<ActiveContract, 'start_date' | 'end_date' | 'payment_day'>,
  payments: ContractPayment[],
  today: Date,
): Date | null {
  const covered = new Set(
    payments.filter((payment) => COVERED_STATUSES.includes(payment.status)).map((payment) => payment.billing_month.slice(0, 7)),
  );

  const start = parseISODate(contract.start_date);
  const from = start > today ? start : today;
  const endISO = contract.end_date;

  // payment_day va de 1 a 28 (check en la base): existe en todos los meses
  let candidate = new Date(from.getFullYear(), from.getMonth(), contract.payment_day);
  if (candidate < from) candidate = new Date(from.getFullYear(), from.getMonth() + 1, contract.payment_day);

  // Tope de dos años para no iterar sin fin con datos inesperados
  for (let i = 0; i < 24; i++) {
    if (endISO && toISODate(candidate) > endISO) return null;
    if (!covered.has(monthKey(candidate))) return candidate;
    candidate = new Date(candidate.getFullYear(), candidate.getMonth() + 1, contract.payment_day);
  }
  return null;
}
