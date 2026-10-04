import { useState } from 'react';

import { translateError } from '@/lib/errors';

/**
 * Ejecuta una acción sobre una cuota (confirmar, rechazar, marcar pagado,
 * avisar) y refresca la lista. Guarda qué cuota está en curso para su botón.
 */
export function usePaymentAction(onDone: () => void) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(paymentId: string, action: () => Promise<void>) {
    setPendingId(paymentId);
    setError(null);
    try {
      await action();
      onDone();
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setPendingId(null);
    }
  }

  return { run, pendingId, error };
}
