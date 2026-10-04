import { useLocalSearchParams } from 'expo-router';

import { TicketsScreen } from '@/features/tickets/components/TicketsScreen';

// Tickets del contrato (mockups prop_tickets_propietario / _inquilino / _gestor). Inquilino y `tickets`.
// `filter` abre la lista ya filtrada (ej. 'mine' desde el panel del gestor).
export default function ContractTickets() {
  const { id, filter } = useLocalSearchParams<{ id: string; filter?: string }>();
  return <TicketsScreen contractId={id} filter={filter} />;
}
