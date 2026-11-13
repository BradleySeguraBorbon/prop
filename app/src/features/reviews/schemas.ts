import { z } from 'zod';

// Los mensajes son claves de i18n del namespace common; la pantalla los traduce.
// El límite es el mismo que exige la base (migración review_mutual_reveal).
export const REVIEW_COMMENT_MAX = 280;

/** Calificación obligatoria (0 es "sin elegir") y comentario opcional */
export const reviewSchema = z.object({
  rating: z.number().int().min(1, 'validation.rating').max(5),
  comment: z.string().trim().max(REVIEW_COMMENT_MAX, 'validation.maxLength'),
});

export type ReviewForm = z.infer<typeof reviewSchema>;
