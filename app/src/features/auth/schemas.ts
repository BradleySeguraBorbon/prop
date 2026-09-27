import { z } from 'zod';

import type { UserRole } from './types';

// Los mensajes son claves de i18n del namespace common; la pantalla los traduce
export const PASSWORD_MIN = 8;

export const REGISTER_ROLES = ['inquilino', 'propietario', 'gestor'] as const satisfies readonly UserRole[];

const requiredText = z.string().trim().min(1, 'validation.required');
const email = requiredText.pipe(z.email('validation.invalidEmail'));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'validation.required'),
});

export const registerSchema = z
  .object({
    role: z.enum(REGISTER_ROLES),
    name: requiredText,
    lastName: requiredText,
    email,
    // Se acepta "8888 8888" o "88888888": cuentan solo los dígitos
    phone: z.string().refine((value) => value.replace(/\D/g, '').length === 8, 'validation.invalidPhone'),
    password: z.string().min(PASSWORD_MIN, 'validation.passwordMin'),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((value) => value, 'validation.acceptTerms'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'validation.passwordsMismatch',
  });

export type LoginForm = z.infer<typeof loginSchema>;
export type RegisterForm = z.infer<typeof registerSchema>;
