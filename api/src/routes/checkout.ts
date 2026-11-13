import { Router } from 'express';
import { z } from 'zod';

import { getGateway } from '../lib/payments/gateway.js';
import { requireAuth, type AuthLocals } from '../middleware/auth.js';
import { fromDbError } from '../middleware/errors.js';
import { validate } from '../middleware/validate.js';

export const checkoutRouter = Router();

const bodySchema = z.object({
  planId: z.uuid(),
  extraUnits: z.number().int().min(0).max(50).default(0),
  method: z.enum(['tarjeta', 'sinpe_movil']),
});

/**
 * Inicia el pago de un plan. La base valida y calcula el monto (create_checkout, con el
 * JWT del propietario); luego la pasarela crea el cobro. La suscripción no se crea aquí:
 * la activa el webhook (routes/webhooks.ts) cuando la pasarela confirma el pago.
 */
checkoutRouter.post('/', requireAuth, validate('body', bodySchema), async (_req, res) => {
  const { supabase } = res.locals as AuthLocals;
  const { planId, extraUnits, method } = res.locals.body as z.infer<typeof bodySchema>;

  const { data, error } = await supabase.rpc('create_checkout', {
    p_plan_id: planId,
    p_extra_units: extraUnits,
    p_payment_method: method,
  });
  if (error) throw fromDbError(error);

  const { transaction_id: transactionId, amount } = data[0];
  const { paymentUrl } = await getGateway().createPayment({
    transactionId,
    amount: Number(amount),
    method,
    description: 'Propik subscription',
  });

  res.status(201).json({ transactionId, amount: Number(amount), paymentUrl });
});
