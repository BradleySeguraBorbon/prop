import { useEffect, useSyncExternalStore } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';

import { fetchSavedIds, saveProperty, unsaveProperty } from './api';

/**
 * Ids guardados, compartidos por todas las pantallas (detalle, búsqueda y
 * Guardados) para que el corazón coincida en todas sin volver a consultar.
 * Se cargan una vez por usuario; cada cambio se ve al instante y se revierte si falla.
 */
type Store = { userId: string | null; ids: Set<string>; ready: boolean };

let store: Store = { userId: null, ids: new Set(), ready: false };
const listeners = new Set<() => void>();

function setStore(next: Store) {
  store = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function setSaved(propertyId: string, saved: boolean) {
  const ids = new Set(store.ids);
  if (saved) ids.add(propertyId);
  else ids.delete(propertyId);
  setStore({ ...store, ids });
}

/** Guardar es solo del inquilino: para otros roles, `enabled` es false y no se muestra el corazón */
export function useSavedProperties() {
  const { profile } = useAuth();
  const userId = profile?.role === 'inquilino' ? profile.id : null;
  const current = useSyncExternalStore(subscribe, () => store);

  useEffect(() => {
    if (!userId || store.userId === userId) return;
    setStore({ userId, ids: new Set(), ready: false });
    fetchSavedIds()
      .then((ids) => {
        if (store.userId === userId) setStore({ userId, ids: new Set(ids), ready: true });
      })
      // Sin la lista, los corazones salen vacíos; guardar sigue funcionando
      .catch(() => undefined);
  }, [userId]);

  async function toggle(propertyId: string) {
    if (!userId) return;
    const saved = !store.ids.has(propertyId);
    setSaved(propertyId, saved);
    try {
      await (saved ? saveProperty(userId, propertyId) : unsaveProperty(userId, propertyId));
    } catch {
      setSaved(propertyId, !saved);
    }
  }

  return {
    enabled: userId !== null,
    /** Ya se conocen los guardados de este usuario */
    ready: current.userId === userId && current.ready,
    isSaved: (propertyId: string) => current.userId === userId && current.ids.has(propertyId),
    toggle,
  };
}
