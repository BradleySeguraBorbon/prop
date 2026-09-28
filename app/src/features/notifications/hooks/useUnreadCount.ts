import { useFocusQuery } from '@/lib/useFocusQuery';

import { countUnreadNotifications } from '../api';

// Contador para el acceso rápido de Notificaciones; un error se muestra como 0
export function useUnreadCount(): number {
  const { data } = useFocusQuery(countUnreadNotifications);
  return data ?? 0;
}
