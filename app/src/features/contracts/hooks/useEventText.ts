import { useTranslation } from 'react-i18next';

import { useFormatters } from '@/lib/format';
import type { Enums } from '@/types/database';

import type { ContractEvent } from '../api';

// Los mismos del check contract_events_event_code_check, con su clave de i18n en camelCase.
// Un código nuevo necesita su línea aquí y su texto en es y en.
const EVENT_KEYS = {
  'contract.created': 'contract.created',
  'contract.edited': 'contract.edited',
  'contract.status_changed': 'contract.statusChanged',
  'ticket.created': 'ticket.created',
  'ticket.assigned': 'ticket.assigned',
  'ticket.unassigned': 'ticket.unassigned',
  'ticket.edited': 'ticket.edited',
  'ticket.status_changed': 'ticket.statusChanged',
  'ticket.updated': 'ticket.updated',
  'payment.paid': 'payment.paid',
  'payment.overdue': 'payment.overdue',
  'payment.pending': 'payment.pending',
  'payment.reported': 'payment.reported',
  'payment.changed': 'payment.changed',
} as const;

type EventCode = keyof typeof EVENT_KEYS;

const isEventCode = (code: string | null): code is EventCode => !!code && Object.prototype.hasOwnProperty.call(EVENT_KEYS, code);

/**
 * Texto de un evento de la bitácora en el idioma activo.
 * Con código se arma desde event_data; sin código (eventos manuales o
 * anteriores a los códigos) se muestra su título.
 */
export function useEventText() {
  const { t } = useTranslation('contracts');
  const { t: tCommon } = useTranslation();
  const format = useFormatters();

  return (event: Pick<ContractEvent, 'event_code' | 'event_data' | 'event_type' | 'title'>): string => {
    if (!isEventCode(event.event_code)) {
      return event.title ?? t('logbook.untitled');
    }

    const data = (event.event_data && typeof event.event_data === 'object' && !Array.isArray(event.event_data)
      ? event.event_data
      : {}) as Record<string, unknown>;
    const text = (value: unknown) => (typeof value === 'string' ? value : '');

    let status = '';
    if (event.event_code === 'contract.status_changed') {
      status = tCommon(`contracts.status.${text(data.to) as Enums<'contract_status'>}`);
    } else if (event.event_code === 'ticket.status_changed') {
      status = tCommon(`tickets.status.${text(data.status) as Enums<'ticket_status'>}`);
    }

    return t(`logbook.events.${EVENT_KEYS[event.event_code]}`, {
      title: text(data.ticket_title),
      month: /^\d{4}-\d{2}$/.test(text(data.month)) ? format.month(text(data.month)) : '',
      status,
    });
  };
}
