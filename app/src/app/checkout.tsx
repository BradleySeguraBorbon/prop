import { useLocalSearchParams } from 'expo-router';

import { CheckoutScreen } from '@/features/subscriptions/components/CheckoutScreen';

// Confirmar pago (mockup prop_checkout). `planId` es el plan elegido. Solo el propietario
export default function CheckoutRoute() {
  const { planId } = useLocalSearchParams<{ planId: string }>();
  return <CheckoutScreen planId={planId} />;
}
