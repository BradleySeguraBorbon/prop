import { useLocalSearchParams } from 'expo-router';

import { ReviewScreen } from '@/features/reviews/components/ReviewScreen';

// Reseñas de un contrato finalizado (mockup prop_resenas). Inquilino y dueño, una sobre el otro.
export default function ReviewRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReviewScreen contractId={id} />;
}
