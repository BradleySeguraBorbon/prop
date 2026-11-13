import { timingSafeEqual } from 'node:crypto';

import { Router, type RequestHandler } from 'express';
import { z } from 'zod';

import { env } from '../env.js';
import { supabaseAdmin } from '../lib/supabase.js';
import { ApiError, fromDbError } from '../middleware/errors.js';
import { validate } from '../middleware/validate.js';

export const webhooksRouter = Router();

/**
 * Verificación del aviso. Hoy compara un secreto compartido; al elegir la pasarela se
 * reemplaza por la verificación de su firma (que suele exigir el body crudo, antes de express.json).
 */
const verifyWebhook: RequestHandler = (req, _res, next) => {
  const expected = env.PAYMENT_WEBHOOK_SECRET;
  if (!expected) {
    throw new ApiError('PAYMENT_GATEWAY_UNAVAILABLE', 503);
  }
  const received = Buffer.from(String(req.headers['x-webhook-secret'] ?? ''));
  const wanted = Buffer.from(expected);
  if (received.length !== wanted.length || !timingSafeEqual(received, wanted)) {
    throw new ApiError('UNAUTHORIZED', 401);
  }
  next();
};

// Forma normalizada del aviso: el adaptador de cada pasarela la arma a partir del suyo
const bodySchema = z.object({
  transactionId: z.uuid(),
  paid: z.boolean(),
  reference: z.string().min(1).optional(),
});

/**
 * La pasarela avisa el resultado del cobro. Sin usuario, así que usa service_role;
 * complete_checkout es idempotente, porque las pasarelas reenvían los avisos.
 */
webhooksRouter.post('/payments', verifyWebhook, validate('body', bodySchema), async (_req, res) => {
  const { transactionId, paid, reference } = res.locals.body as z.infer<typeof bodySchema>;

  const { error } = await supabaseAdmin().rpc('complete_checkout', {
    p_transaction_id: transactionId,
    p_paid: paid,
    p_gateway_reference: reference,
  });
  if (error) throw fromDbError(error, 404);

  res.json({ received: true });
});
