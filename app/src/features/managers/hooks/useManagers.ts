import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchPropertyManagers } from '../api';

/**
 * Gestores de la propiedad. La lista muestra los activos y pendientes; las
 * asignaciones rechazadas o revocadas se conservan para reinvitar sobre la misma fila.
 */
export function useManagers(propertyId: string) {
  const fetcher = useCallback(async () => {
    const data = await fetchPropertyManagers(propertyId);
    const visible = data.assignments.filter(
      (assignment) => assignment.status === 'activo' || assignment.status === 'pendiente',
    );
    return {
      ...data,
      visible,
      counts: {
        active: visible.filter((assignment) => assignment.status === 'activo').length,
        pending: visible.filter((assignment) => assignment.status === 'pendiente').length,
      },
    };
  }, [propertyId]);

  return useFocusQuery(fetcher);
}
