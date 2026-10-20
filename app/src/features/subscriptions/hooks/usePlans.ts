import { useCallback } from 'react';

import { useFocusQuery } from '@/lib/useFocusQuery';

import { countManagedProperties, fetchCurrentSubscription, fetchPlans } from '../api';
import { groupPlans } from '../plans';

// Planes agrupados, suscripción vigente y cuántas propiedades gestiona hoy el dueño
export function usePlans(ownerId: string) {
  const fetcher = useCallback(async () => {
    const [plans, subscription, managedCount] = await Promise.all([
      fetchPlans(),
      fetchCurrentSubscription(ownerId),
      countManagedProperties(ownerId),
    ]);
    return { plans, families: groupPlans(plans), subscription, managedCount };
  }, [ownerId]);

  return useFocusQuery(fetcher);
}
