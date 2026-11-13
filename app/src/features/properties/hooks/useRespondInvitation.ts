import { useState } from 'react';

import { translateError } from '@/lib/errors';

import { respondInvitation } from '../api';

// Aceptar o rechazar una invitación; onDone refresca el panel
export function useRespondInvitation(onDone: () => void) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function respond(assignmentId: string, status: 'activo' | 'rechazado') {
    setPendingId(assignmentId);
    setError(null);
    try {
      await respondInvitation(assignmentId, status);
      onDone();
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setPendingId(null);
    }
  }

  return { respond, pendingId, error };
}
