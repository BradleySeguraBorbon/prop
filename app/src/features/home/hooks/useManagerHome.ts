import { useCallback } from 'react';

import { toISODate, today } from '@/lib/dates';
import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchManagerHome } from '../api';
import type { PendingItem } from '../types';

// Métricas y pendientes del gestor: sus tickets, las visitas de hoy y lo que falta asignar
export function useManagerHome(managerId: string) {
  const fetcher = useCallback(async () => {
    const { assignments, tickets } = await fetchManagerHome(managerId);
    const todayISO = toISODate(today());

    const mine = tickets.filter((ticket) => ticket.assignee_id === managerId);
    const visitsToday = mine.filter((ticket) => ticket.scheduled_for === todayISO);
    const invitations = assignments.filter((assignment) => assignment.status === 'pendiente').length;

    const stats = {
      assigned: assignments.filter((assignment) => assignment.status === 'activo').length,
      open: mine.length,
      visitsToday: visitsToday.length,
    };

    // Tickets sin responsable, agrupados por propiedad
    const unassigned = new Map<string, { title: string; count: number }>();
    for (const ticket of tickets) {
      if (ticket.assignee_id) continue;
      const { id, title } = ticket.contract.property;
      const entry = unassigned.get(id) ?? { title, count: 0 };
      entry.count += 1;
      unassigned.set(id, entry);
    }

    const pending: PendingItem[] = [
      ...(invitations > 0 ? [{ kind: 'invitations', key: 'invitations', count: invitations } as const] : []),
      ...visitsToday.map(
        (ticket): PendingItem => ({
          kind: 'visitToday',
          key: ticket.id,
          ticket: ticket.title,
          property: ticket.contract.property.title,
        }),
      ),
      ...[...unassigned].map(
        ([id, { title, count }]): PendingItem => ({ kind: 'unassignedTickets', key: `unassigned-${id}`, count, property: title }),
      ),
    ];

    return { stats, pending };
  }, [managerId]);

  return useFocusQuery(fetcher);
}
