import { z } from 'zod';

import { phoneSchema } from '@/lib/phone';

// Los mensajes son claves de i18n del namespace common; la pantalla los traduce
const requiredText = z.string().trim().min(1, 'validation.required');

/** Lo editable del perfil. La foto va aparte (uri local nueva o la actual) */
export const profileSchema = z.object({
  name: requiredText,
  lastName: requiredText,
  phone: phoneSchema,
});

export type ProfileForm = z.infer<typeof profileSchema>;
