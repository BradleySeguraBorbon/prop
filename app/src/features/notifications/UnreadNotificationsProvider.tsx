import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { countUnreadNotifications } from './api';

type UnreadState = {
  unread: number;
  /** Vuelve a contar, ej. al cambiar de pestaña o al marcar como leídas */
  refresh: () => void;
};

const UnreadContext = createContext<UnreadState | null>(null);

/**
 * Contador de notificaciones sin leer para la barra de pestañas y los inicios.
 * Sin tiempo real por ahora: cuenta al montar, al cambiar de pestaña (las pestañas
 * llaman a refresh), al volver la app a primer plano y al marcar como leídas.
 * Para sumar Realtime basta con suscribirse aquí y llamar a refresh: nada más cambia.
 */
export function UnreadNotificationsProvider({ children }: { children: ReactNode }) {
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(() => {
    countUnreadNotifications()
      .then(setUnread)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  return <UnreadContext.Provider value={{ unread, refresh }}>{children}</UnreadContext.Provider>;
}

export function useUnreadNotifications(): UnreadState {
  const context = useContext(UnreadContext);
  if (!context) {
    throw new Error('useUnreadNotifications must be used inside <UnreadNotificationsProvider>');
  }
  return context;
}
