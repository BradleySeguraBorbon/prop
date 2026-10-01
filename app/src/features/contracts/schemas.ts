import { z } from 'zod';

// Los mensajes son claves de i18n del namespace common; la pantalla los traduce

/** La base acepta días del 1 al 28, para que existan en todos los meses */
export const PAYMENT_DAY_MIN = 1;
export const PAYMENT_DAY_MAX = 28;

export const contractRequestSchema = z
  .object({
    // Se acepta "285 000" o "285000": cuentan solo los dígitos
    monthlyAmount: z
      .string()
      .refine((value) => value.replace(/\D/g, '').length > 0, 'validation.required')
      .refine((value) => Number(value.replace(/\D/g, '')) > 0, 'validation.positiveAmount'),
    paymentDay: z.number().int().min(PAYMENT_DAY_MIN).max(PAYMENT_DAY_MAX),
    /** "YYYY-MM-DD" */
    startDate: z.string().min(1, 'validation.required'),
    endDate: z.string().nullable(),
  })
  // Las fechas "YYYY-MM-DD" se comparan bien como texto
  .refine((form) => !form.endDate || form.endDate > form.startDate, {
    path: ['endDate'],
    message: 'validation.endAfterStart',
  });

export type ContractRequestForm = z.infer<typeof contractRequestSchema>;
