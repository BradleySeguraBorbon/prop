import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  // Solo para el webhook de pagos, donde no hay usuario. Opcionales hasta elegir la pasarela
  SUPABASE_SECRET_KEY: z.string().min(1).optional(),
  PAYMENT_WEBHOOK_SECRET: z.string().min(1).optional(),
  // "demo" aprueba los pagos sin cobrar (requiere SUPABASE_SECRET_KEY). Sin valor, el checkout no está disponible
  PAYMENT_GATEWAY: z.enum(['demo']).optional(),
  // Clave de Google AI Studio (plan gratuito) para la búsqueda con IA. Sin ella responde AI_UNAVAILABLE
  AI_API_KEY: z.string().min(1).optional(),
  // Alias que apunta al Flash vigente; se puede fijar un modelo concreto
  AI_MODEL: z.string().min(1).default('gemini-flash-latest'),
  // Modelo para el último intento cuando el principal responde 503 (saturado)
  AI_FALLBACK_MODEL: z.string().min(1).optional(),
  // Cuánto razona el modelo antes de responder. Por defecto Gemini 3 usa "high" y tarda decenas de segundos
  AI_THINKING_LEVEL: z.enum(['minimal', 'low', 'medium', 'high']).default('low'),
});

// A blank line in .env arrives as '': treat it as missing, so optional variables can be left empty
const values = Object.fromEntries(Object.entries(process.env).filter(([, value]) => value?.trim() !== ''));

const parsed = schema.safeParse(values);

if (!parsed.success) {
  // Falla al arrancar: sin estas variables ninguna ruta funciona
  console.error('Invalid environment variables in api/.env:');
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
