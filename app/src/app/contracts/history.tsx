import { useLocalSearchParams } from 'expo-router';

import { HistoryScreen } from '@/features/contracts/components/HistoryScreen';

// Historial de contratos finalizados (mockups prop_historial_contratos_*). `propertyId` lo limita a una propiedad.
export default function HistoryRoute() {
  const { propertyId } = useLocalSearchParams<{ propertyId?: string }>();
  return <HistoryScreen propertyId={propertyId} />;
}
