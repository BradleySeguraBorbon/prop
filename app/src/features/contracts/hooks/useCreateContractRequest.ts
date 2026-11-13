import { useState } from 'react';

import { translateError } from '@/lib/errors';

import { createContractRequest, type ContractRequestInput } from '../api';

// Enviar la solicitud de contrato; onDone vuelve al detalle
export function useCreateContractRequest(onDone: () => void) {
  const [error, setError] = useState<string | null>(null);

  async function submit(input: ContractRequestInput) {
    setError(null);
    try {
      await createContractRequest(input);
      onDone();
    } catch (reason) {
      setError(translateError(reason));
    }
  }

  return { submit, error };
}
