import { useState } from 'react';

import { translateError } from '@/lib/errors';

import { respondContractRequest } from '../api';

/**
 * Aceptar o rechazar una solicitud. onDone recibe si se aceptó: al aceptar
 * hay que refrescar el contrato activo, que cambia las pestañas y el inicio.
 */
export function useRespondContractRequest(onDone: (accepted: boolean) => void) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function respond(requestId: string, accept: boolean) {
    setPendingId(requestId);
    setError(null);
    try {
      await respondContractRequest(requestId, accept);
      onDone(accept);
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setPendingId(null);
    }
  }

  return { respond, pendingId, error };
}
