import { useCallback } from 'react';

import { toISODate, today } from '@/lib/dates';
import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchManagerPanel } from '../api';
import { countByProperty, fullName, toSummary } from '../summary';
import type { Invitation, ManagerPanelItem, ManagerRole } from '../types';

// Propiedades a cargo del gestor, sus invitaciones pendientes y las métricas de sus tickets
export function useManagerPanel(managerId: string) {
  const fetcher = useCallback(async () => {
    const { assignments, tickets, activeByProperty } = await fetchManagerPanel(managerId);
    const todayISO = toISODate(today());
    const openTickets = countByProperty(tickets);

    const items: ManagerPanelItem[] = [];
    const invitations: Invitation[] = [];
    for (const assignment of assignments) {
      // Una propiedad que el gestor no puede ver no se muestra
      if (!assignment.property) continue;
      const property = toSummary(assignment.property);
      const role = assignment.role_id as ManagerRole;
      const ownerName = fullName(assignment.property.owner);

      if (assignment.status === 'pendiente') {
        invitations.push({
          assignmentId: assignment.id,
          role,
          property,
          ownerName,
          canRespond: activeByProperty.get(property.id) ?? false,
        });
      } else {
        items.push({
          ...property,
          assignmentId: assignment.id,
          contractId: assignment.property.contracts[0]?.id ?? null,
          role,
          ownerName,
          openTickets: openTickets.get(property.id) ?? 0,
        });
      }
    }

    const mine = tickets.filter((ticket) => ticket.assignee_id === managerId);
    const stats = {
      open: mine.filter((ticket) => ticket.status === 'abierto').length,
      inProgress: mine.filter((ticket) => ticket.status === 'en_progreso').length,
      visitsToday: mine.filter((ticket) => ticket.scheduled_for === todayISO).length,
    };

    return { items, invitations, stats };
  }, [managerId]);

  return useFocusQuery(fetcher);
}
