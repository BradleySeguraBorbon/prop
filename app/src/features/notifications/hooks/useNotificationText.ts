import { useTranslation } from 'react-i18next';

import { useFormatters } from '@/lib/format';
import type { Enums } from '@/types/database';

import type { AppNotification } from '../api';

// Los códigos que crean los triggers (migración notification_codes), con su clave de i18n.
// Un código nuevo necesita su línea aquí y su texto en es y en.
const CODE_KEYS = {
  'ticket.created': 'ticket.created',
  'ticket.assigned': 'ticket.assigned',
  'ticket.updated': 'ticket.updated',
  'payment.reported': 'payment.reported',
  'payment.paid': 'payment.paid',
  'payment.pending': 'payment.pending',
  'payment.overdue': 'payment.overdue',
  'contract.ended': 'contract.ended',
  'contract.edited': 'contract.edited',
  'contract_request.received': 'contractRequest.received',
  'contract_request.accepted': 'contractRequest.accepted',
  'contract_request.rejected': 'contractRequest.rejected',
  'contract_request.cancelled': 'contractRequest.cancelled',
  'manager.invited': 'manager.invited',
  'manager.accepted': 'manager.accepted',
  'manager.declined': 'manager.declined',
  'review.received': 'review.received',
} as const;

type NotificationCode = keyof typeof CODE_KEYS;

const isCode = (code: string | null): code is NotificationCode =>
  !!code && Object.prototype.hasOwnProperty.call(CODE_KEYS, code);

/** Datos de la notificación como objeto, aunque la columna venga vacía */
export function notificationData(notification: Pick<AppNotification, 'data'>): Record<string, unknown> {
  const { data } = notification;
  return (data && typeof data === 'object' && !Array.isArray(data) ? data : {}) as Record<string, unknown>;
}

/**
 * Título y cuerpo de una notificación en el idioma activo, armados desde su código
 * y sus datos. Sin código (filas anteriores a los códigos) se muestra lo guardado.
 */
export function useNotificationText() {
  const { t } = useTranslation('notifications');
  const { t: tCommon } = useTranslation();
  const format = useFormatters();

  return (notification: Pick<AppNotification, 'code' | 'data' | 'title' | 'body'>) => {
    if (!isCode(notification.code)) {
      return { title: notification.title ?? '', body: notification.body ?? '' };
    }

    const data = notificationData(notification);
    const text = (value: unknown) => (typeof value === 'string' ? value : '');

    // Variantes del mismo código según sus datos
    let key: string = CODE_KEYS[notification.code];
    if (notification.code === 'ticket.updated' && data.status) key = 'ticket.statusChanged';
    if (notification.code === 'contract.ended' && data.status === 'cancelado') key = 'contract.cancelled';
    if (notification.code === 'contract_request.received' && data.reactivation === true) key = 'contractRequest.reactivation';

    const params = {
      actor: text(data.actor_name) || t('someone'),
      property: text(data.property_title),
      ticket: text(data.ticket_title),
      number: typeof data.ticket_number === 'number' ? data.ticket_number : '',
      month: /^\d{4}-\d{2}$/.test(text(data.month)) ? format.month(text(data.month)) : '',
      status: data.status ? tCommon(`tickets.status.${text(data.status) as Enums<'ticket_status'>}`) : '',
      role: data.role_id ? tCommon(`managerRoles.${text(data.role_id) as 'mantenimiento'}`).toLowerCase() : '',
    };

    return {
      title: t(`events.${key as typeof CODE_KEYS[NotificationCode]}.title`, params),
      body: t(`events.${key as typeof CODE_KEYS[NotificationCode]}.body`, params),
    };
  };
}
