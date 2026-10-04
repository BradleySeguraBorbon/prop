import type { Enums } from '@/types/database';

import type { Ticket } from './api';

/**
 * Variante de la lista (mockups prop_tickets_*): cambia solo la segunda píldora.
 * El dueño filtra los sin responsable; el gestor, los asignados a él; el inquilino, ninguna.
 */
export type TicketsVariant = 'owner' | 'manager' | 'tenant';

export type TicketFilter = 'all' | 'unassigned' | 'mine' | 'open' | 'inProgress' | 'resolved';

export const VARIANT_FILTERS: Record<TicketsVariant, TicketFilter[]> = {
  owner: ['all', 'unassigned', 'open', 'inProgress', 'resolved'],
  manager: ['all', 'mine', 'open', 'inProgress', 'resolved'],
  tenant: ['all', 'open', 'inProgress', 'resolved'],
};

/** Filtro inicial: el que llega por parámetro, si la variante lo tiene */
export function initialFilter(variant: TicketsVariant, param: string | undefined): TicketFilter {
  return VARIANT_FILTERS[variant].find((filter) => filter === param) ?? 'all';
}

export function matchesFilter(ticket: Ticket, filter: TicketFilter, userId: string | undefined): boolean {
  switch (filter) {
    case 'unassigned':
      return ticket.assignee_id === null;
    case 'mine':
      return ticket.assignee_id === userId;
    case 'open':
      return ticket.status === 'abierto';
    case 'inProgress':
      return ticket.status === 'en_progreso';
    case 'resolved':
      return ticket.status === 'resuelto';
    default:
      return true;
  }
}

const STATUS_ORDER: Record<Enums<'ticket_status'>, number> = { abierto: 0, en_progreso: 1, resuelto: 2 };
const PRIORITY_ORDER: Record<Enums<'ticket_priority'>, number> = { alta: 0, media: 1, baja: 2 };

/** Abiertos, en progreso y resueltos; dentro de cada estado, la prioridad más alta y el más reciente primero */
export function sortTickets(tickets: Ticket[]): Ticket[] {
  return [...tickets].sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
      b.created_at.localeCompare(a.created_at),
  );
}
