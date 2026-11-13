import { fromDbError } from '../../middleware/errors.js';
import { supabaseAdmin } from '../supabase.js';
import type { PaymentGateway } from './gateway.js';

/**
 * Pasarela de demostración (PAYMENT_GATEWAY=demo): no cobra nada. Aprueba el pago al
 * instante con complete_checkout, como haría el webhook de una pasarela real, y devuelve
 * un enlace de la app que lleva de vuelta a Planes con la suscripción ya activa.
 */
export const demoGateway: PaymentGateway = {
  async createPayment({ transactionId }) {
    const { error } = await supabaseAdmin().rpc('complete_checkout', {
      p_transaction_id: transactionId,
      p_paid: true,
      p_gateway_reference: `DEMO-${transactionId}`,
    });
    if (error) throw fromDbError(error);

    return { paymentUrl: 'prop://plans' };
  },
};
