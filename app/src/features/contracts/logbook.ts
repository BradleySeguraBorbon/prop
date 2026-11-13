import type { LogbookEvent } from './api';

export type LogbookDay = { day: string; events: LogbookEvent[] };

/**
 * Agrupa los eventos por `occurred_on`. Asume que `events` ya llega ordenado
 * (occurred_on asc, created_at asc, lo hace `fetchContractLogbook`): aquí solo
 * se agrupa, sin volver a ordenar.
 */
export function groupLogbook(events: LogbookEvent[]): LogbookDay[] {
  const days = new Map<string, LogbookEvent[]>();
  for (const event of events) {
    days.set(event.occurred_on, [...(days.get(event.occurred_on) ?? []), event]);
  }
  return [...days].map(([day, dayEvents]) => ({ day, events: dayEvents }));
}

export type LogbookKind = 'pago' | 'ticket' | 'contratoEvento';

/** Los 4 event_type de la base en los 3 grupos visuales de la leyenda: contrato y evento comparten color */
export function logbookKind(eventType: LogbookEvent['event_type']): LogbookKind {
  if (eventType === 'pago') return 'pago';
  if (eventType === 'ticket') return 'ticket';
  return 'contratoEvento';
}
