import { useCallback } from 'react';

import { fetchContractPayments } from '@/features/contracts/api';
import { nextPaymentDate } from '@/features/contracts/payments';
import { today } from '@/lib/dates';
import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchPropertyDetail } from '../api';

// Detalle de gestión: la propiedad, su contrato activo con el próximo cobro (o la solicitud pendiente) y el resumen de gestores
export function usePropertyDetail(propertyId: string) {
  const fetcher = useCallback(async () => {
    const { property, openTickets, canManage, canContract } = await fetchPropertyDetail(propertyId);
    if (!property) return null;

    const contract = property.contracts[0] ?? null;
    const nextPayment = contract ? nextPaymentDate(contract, await fetchContractPayments(contract.id), today()) : null;

    return {
      property,
      canManage,
      canContract,
      contract,
      pendingRequest: property.requests[0] ?? null,
      nextPayment,
      openTickets,
      photos: [...property.photos].sort((a, b) => a.sort_order - b.sort_order).map((photo) => photo.url),
      managers: {
        active: property.managers.filter((manager) => manager.status === 'activo'),
        pending: property.managers.filter((manager) => manager.status === 'pendiente'),
      },
    };
  }, [propertyId]);

  return useFocusQuery(fetcher);
}
