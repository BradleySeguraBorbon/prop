import { Linking } from 'react-native';
import { useState } from 'react';

import { translateError } from '@/lib/errors';

import { startCheckout } from '../api';
import type { PaymentMethod } from '../plans';

/**
 * Inicia el pago por la API y abre la página de la pasarela donde se completa.
 * Al volver a Planes, la pantalla se refresca sola y muestra la suscripción nueva
 * una vez que el webhook la activó.
 */
export function useCheckout() {
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay(input: { planId: string; extraUnits: number; method: PaymentMethod }) {
    setIsPaying(true);
    setError(null);
    try {
      const { paymentUrl } = await startCheckout(input);
      await Linking.openURL(paymentUrl);
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setIsPaying(false);
    }
  }

  return { pay, isPaying, error };
}
