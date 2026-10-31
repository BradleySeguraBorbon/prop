import { z } from 'zod';

import { phoneSchema } from '@/lib/phone';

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

// Datos del perfil: los pide el registro y, tras entrar con Google, completar el perfil
export const profileSchema = z.object({
  role: z.enum(REGISTER_ROLES),
  name: requiredText,
  lastName: requiredText,
  phone: phoneSchema,
});

export const registerSchema = profileSchema
  .extend({
    email,
    password: z.string().min(PASSWORD_MIN, 'validation.passwordMin'),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((value) => value, 'validation.acceptTerms'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'validation.passwordsMismatch',
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    password: z.string().min(PASSWORD_MIN, 'validation.passwordMin'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'validation.passwordsMismatch',
  });

export type LoginForm = z.infer<typeof loginSchema>;
export type ProfileForm = z.infer<typeof profileSchema>;
export type RegisterForm =z.infer<typeof registerSchema>;
export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;
