import { z } from 'zod';

import { parseAmount } from '@/features/properties/schemas';

import type { ContractTermsInput } from './api';

// Los mensajes son claves de i18n del namespace common; la pantalla los traduce

/** La base acepta días del 1 al 28, para que existan en todos los meses */
export const PAYMENT_DAY_MIN = 1;
export const PAYMENT_DAY_MAX = 28;

/** Términos del contrato: los de una solicitud nueva, una reactivación o una edición */
export const contractTermsSchema = z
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

export type ContractTermsForm = z.infer<typeof contractTermsSchema>;

/** Valores del formulario a partir de los términos guardados (contract o solicitud) */
export function termsToForm(terms: { monthly_amount: number; payment_day: number; start_date: string; end_date: string | null }): ContractTermsForm {
  return {
    monthlyAmount: String(terms.monthly_amount),
    paymentDay: terms.payment_day,
    startDate: terms.start_date,
    endDate: terms.end_date,
  };
}

export function formToTerms(form: ContractTermsForm): ContractTermsInput {
  return {
    startDate: form.startDate,
    endDate: form.endDate,
    monthlyAmount: parseAmount(form.monthlyAmount),
    paymentDay: form.paymentDay,
  };
}

/** Evento manual: título, fecha y descripción opcional */
export const contractEventSchema = z.object({
  title: z.string().trim().min(1, 'validation.required'),
  occurredOn: z.string().min(1, 'validation.required'),
  description: z.string().trim(),
});

export type ContractEventForm = z.infer<typeof contractEventSchema>;
