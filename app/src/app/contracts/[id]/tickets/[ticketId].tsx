import { useLocalSearchParams } from 'expo-router';

import { TicketDetailScreen } from '@/features/tickets/components/TicketDetailScreen';

// Detalle de ticket (mockups prop_detalle_ticket_propietario / _inquilino). Inquilino y `tickets`.
export default function ContractTicketDetail() {
  const { id, ticketId } = useLocalSearchParams<{ id: string; ticketId: string }>();
  return <TicketDetailScreen contractId={id} ticketId={ticketId} />;
}
