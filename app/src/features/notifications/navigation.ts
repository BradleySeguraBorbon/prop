import { router } from 'expo-router';

import type { AppNotification } from './api';
import { notificationData } from './hooks/useNotificationText';

/** Abre la pantalla de lo que avisa la notificación, según related_type */
export function openNotificationTarget(notification: Pick<AppNotification, 'code' | 'data' | 'related_type' | 'related_id'>) {
  const data = notificationData(notification);
  const contractId = typeof data.contract_id === 'string' ? data.contract_id : null;
  const relatedId = notification.related_id;

  switch (notification.related_type) {
    case 'ticket':
      if (contractId && relatedId) {
        router.push({ pathname: '/contracts/[id]/tickets/[ticketId]', params: { id: contractId, ticketId: relatedId } });
      }
      return;
    case 'payment':
      if (contractId) router.push({ pathname: '/contracts/[id]/payments', params: { id: contractId } });
      return;
    case 'contract':
      if (relatedId) router.push({ pathname: '/contracts/[id]', params: { id: relatedId } });
      return;
    case 'contract_request':
      // Aceptada: ya hay contrato, se abre ese; si no, la solicitud
      if (notification.code === 'contract_request.accepted' && contractId) {
        router.push({ pathname: '/contracts/[id]', params: { id: contractId } });
      } else if (relatedId) {
        router.push({ pathname: '/contracts/requests/[id]', params: { id: relatedId } });
      }
      return;
    case 'review':
      if (contractId) router.push({ pathname: '/contracts/[id]/review', params: { id: contractId } });
      return;
    case 'property_manager':
      router.navigate('/properties');
      return;
  }
}
