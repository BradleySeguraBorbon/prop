import { useUnreadNotifications } from '../UnreadNotificationsProvider';

// Contador para los accesos de Notificaciones (inicios y panel); un error se muestra como 0
export function useUnreadCount(): number {
  return useUnreadNotifications().unread;
}
