import type { ManagerRole } from '@/features/managers/api';
import type { Enums } from '@/types/database';

import type { PropertyStatus } from './api';

export type { ManagerRole };

/**
 * Indicador de la tarjeta del panel. Solo datos: el componente arma el texto
 * en el idioma activo. Lo más urgente gana: pago atrasado, tickets y, si no hay
 * nada pendiente, el estado de la propiedad.
 */
export type PropertyBadge =
  | { kind: 'overdue' }
  | { kind: 'tickets'; count: number }
  | { kind: 'upToDate' }
  | { kind: 'status'; status: PropertyStatus };

/** Datos comunes de una propiedad en las listas del panel */
export type PropertySummary = {
  id: string;
  title: string;
  status: PropertyStatus;
  monthlyPrice: number;
  /** Distrito o, si falta, cantón */
  place: string | null;
  photoUrl: string | null;
};

export type OwnerPanelItem = PropertySummary & {
  badge: PropertyBadge;
  /** Contrato activo, destino del acceso "Contrato" */
  contractId: string | null;
};

export type OwnerFilter = 'all' | 'occupied' | 'available';

export type ManagerPanelItem = PropertySummary & {
  assignmentId: string;
  /** Contrato activo, destino del acceso "Contrato" */
  contractId: string | null;
  role: ManagerRole;
  ownerName: string;
  openTickets: number;
};

export type ManagerFilter = 'all' | 'withTickets' | 'clear';

export type Invitation = {
  assignmentId: string;
  role: ManagerRole;
  property: PropertySummary;
  ownerName: string;
  /** Sin plan activo la base no deja aceptar ni rechazar */
  canRespond: boolean;
};

export type ManagerStatus = Enums<'manager_status'>;
