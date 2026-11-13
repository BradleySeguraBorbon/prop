import { useState } from 'react';

import { translateError } from '@/lib/errors';

import { cancelContractRequest } from '../api';

// El dueño o un gestor con `contrato` retira una solicitud pendiente; onDone refresca el detalle
export function useCancelContractRequest(onDone: () => void) {
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel(requestId: string) {
    setIsCancelling(true);
    setError(null);
    try {
      await cancelContractRequest(requestId);
      onDone();
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setIsCancelling(false);
    }
  }

  return { cancel, isCancelling, error };
}
