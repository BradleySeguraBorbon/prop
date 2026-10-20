import { useCallback, useState } from 'react';

import { translateError } from '@/lib/errors';
import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchCurrentSubscription, fetchPropertiesToManage, setPropertyManaged } from '../api';

/**
 * Propiedades del dueño con su bandera `is_managed` y el límite de su plan.
 * Marcar es optimista; si la base lo rechaza (límite o plan vencido), se revierte y se explica.
 */
export function useManagedProperties(ownerId: string) {
  const fetcher = useCallback(async () => {
    const [properties, subscription] = await Promise.all([
      fetchPropertiesToManage(ownerId),
      fetchCurrentSubscription(ownerId),
    ]);
    return { properties, subscription };
  }, [ownerId]);

  const query = useFocusQuery(fetcher);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const properties = (query.data?.properties ?? []).map((property) => ({
    ...property,
    is_managed: overrides[property.id] ?? property.is_managed,
  }));

  async function toggle(propertyId: string, isManaged: boolean) {
    setError(null);
    setPendingId(propertyId);
    setOverrides((current) => ({ ...current, [propertyId]: isManaged }));
    try {
      await setPropertyManaged(propertyId, isManaged);
    } catch (reason) {
      setOverrides((current) => {
        const { [propertyId]: _discarded, ...rest } = current;
        return rest;
      });
      setError(translateError(reason));
    } finally {
      setPendingId(null);
    }
  }

  return {
    isLoading: query.isLoading,
    loadError: query.error,
    refetch: query.refetch,
    hasData: !!query.data,
    properties,
    subscription: query.data?.subscription ?? null,
    managedCount: properties.filter((property) => property.is_managed).length,
    pendingId,
    error,
    toggle,
  };
}
