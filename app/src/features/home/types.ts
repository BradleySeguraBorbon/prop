/**
 * Elemento de la lista "Pendientes". Solo datos: el componente arma el texto
 * en el idioma activo según el `kind`.
 */
export type PendingItem =
  | { kind: 'openTickets'; key: string; count: number; property: string }
  | { kind: 'overduePayment'; key: string; property: string }
  | { kind: 'paymentToConfirm'; key: string; property: string }
  | { kind: 'unassignedTickets'; key: string; count: number; property: string }
  | { kind: 'visitToday'; key: string; ticket: string; property: string }
  | { kind: 'invitations'; key: string; count: number };

export type PendingKind = PendingItem['kind'];
