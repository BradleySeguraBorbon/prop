import { env } from '../../env.js';
import { ApiError } from '../../middleware/errors.js';
import { demoGateway } from './demo.js';

export type PaymentMethod = 'tarjeta' | 'sinpe_movil';

export type CreatePaymentInput = {
  /** Id de la fila de `transactions`: la pasarela debe devolverlo en el webhook */
  transactionId: string;
  /** Monto en colones, calculado por la base */
  amount: number;
  method: PaymentMethod;
  description: string;
};

/**
 * Lo que necesita el checkout de cualquier pasarela. Al elegir una, se implementa esta
 * interfaz y se devuelve desde `getGateway()`; ni la ruta ni la app cambian.
 * Los datos de la tarjeta los captura la pasarela (página o SDK suyo), nunca esta API.
 */
export interface PaymentGateway {
  /** Crea el cobro y devuelve la dirección donde el propietario lo completa */
  createPayment(input: CreatePaymentInput): Promise<{ paymentUrl: string }>;
}

// Mientras no haya pasarela, el checkout llega hasta aquí y responde con este error
const unavailableGateway: PaymentGateway = {
  async createPayment() {
    throw new ApiError('PAYMENT_GATEWAY_UNAVAILABLE', 503);
  },
};

export function getGateway(): PaymentGateway {
  return env.PAYMENT_GATEWAY === 'demo' ? demoGateway : unavailableGateway;
}
