import { useLocalSearchParams } from 'expo-router';

import { Logbook } from '@/features/contracts/components/Logbook';

// Bitácora del contrato (mockup prop_bitacora). Ver: todos los que pueden ver el contrato.
export default function LogbookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Logbook contractId={id} />;
}
