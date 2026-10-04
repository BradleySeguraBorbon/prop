import { useLocalSearchParams } from 'expo-router';

import { PaymentsScreen } from '@/features/payments/components/PaymentsScreen';

// Seguimiento de pagos (mockups prop_seguimiento_pagos_propietario / _inquilino). Inquilino y `pagos`.
export default function ContractPayments() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PaymentsScreen contractId={id} />;
}
