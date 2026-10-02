import { monthKey, parseISODate, toISODate } from '@/lib/dates';

import type { ContractDetail } from './api';

export type CalendarItemKind = 'payment' | 'ticket' | 'event';

/** Lo que pasa un día en el contrato. Solo datos: la pantalla arma el texto */
export type CalendarItem =
  | { key: string; kind: 'payment'; amount: number; status: ContractDetail['payments'][number]['status'] | null }
  | { key: string; kind: 'ticket'; title: string; scheduled: boolean }
  | { key: string; kind: 'event'; title: string; description: string | null };

/** Un día con sus elementos, para la agenda */
export type AgendaDay = { day: string; items: CalendarItem[] };

/** Meses hacia adelante que cubre la agenda: los cobros se generan mes a mes y un contrato sin fin no tiene tope */
const AGENDA_MONTHS = 24;

/** Día local "YYYY-MM-DD" de una marca de tiempo de la base */
const localDay = (timestamp: string) => toISODate(new Date(timestamp));

/**
 * Elementos de cada día entre `from` y `to` (inclusive, "YYYY-MM-DD"):
 * - el cobro de cada mes, en `payment_day`, si el contrato cubre ese día (con el estado de su fila en `payments`, si existe);
 * - tickets, el día en que se reportaron y el día de la visita programada;
 * - eventos manuales, en `occurred_on`.
 */
function buildDays(detail: ContractDetail, from: string, to: string): Map<string, CalendarItem[]> {
  const { contract, payments, tickets, events } = detail;
  const days = new Map<string, CalendarItem[]>();
  const add = (day: string, item: CalendarItem) => {
    if (day < from || day > to) return;
    days.set(day, [...(days.get(day) ?? []), item]);
  };

  const first = parseISODate(from);
  for (
    let month = new Date(first.getFullYear(), first.getMonth(), 1);
    toISODate(month) <= to;
    month.setMonth(month.getMonth() + 1)
  ) {
    const paymentDay = toISODate(new Date(month.getFullYear(), month.getMonth(), contract.payment_day));
    const covered = paymentDay >= contract.start_date && (!contract.end_date || paymentDay <= contract.end_date);
    if (!covered) continue;
    const key = monthKey(month);
    const row = payments.find((payment) => payment.billing_month.slice(0, 7) === key);
    add(paymentDay, { key: `payment-${key}`, kind: 'payment', amount: contract.monthly_amount, status: row?.status ?? null });
  }

  for (const ticket of tickets) {
    add(localDay(ticket.created_at), { key: `ticket-${ticket.id}`, kind: 'ticket', title: ticket.title, scheduled: false });
    if (ticket.scheduled_for) {
      add(localDay(ticket.scheduled_for), { key: `visit-${ticket.id}`, kind: 'ticket', title: ticket.title, scheduled: true });
    }
  }

  for (const event of events) {
    add(event.occurred_on, { key: `event-${event.id}`, kind: 'event', title: event.title ?? '', description: event.description });
  }

  return days;
}

/** Elementos de cada día del mes visible en el calendario */
export function buildCalendarMonth(detail: ContractDetail, month: Date): Map<string, CalendarItem[]> {
  const from = toISODate(new Date(month.getFullYear(), month.getMonth(), 1));
  const to = toISODate(new Date(month.getFullYear(), month.getMonth() + 1, 0));
  return buildDays(detail, from, to);
}

/** Agenda: los días con algo desde hoy, en orden, hasta AGENDA_MONTHS meses adelante */
export function buildAgenda(detail: ContractDetail, today: Date): AgendaDay[] {
  const from = toISODate(today);
  const to = toISODate(new Date(today.getFullYear(), today.getMonth() + AGENDA_MONTHS, today.getDate()));
  return [...buildDays(detail, from, to)].sort(([a], [b]) => a.localeCompare(b)).map(([day, items]) => ({ day, items }));
}

/** Mes con el que abre el calendario: el actual, o el de inicio si el contrato aún no empieza */
export function initialMonth(startDate: string, today: Date): Date {
  const start = parseISODate(startDate);
  return start > today ? start : today;
}
