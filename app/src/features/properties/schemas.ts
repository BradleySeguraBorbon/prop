import { z } from 'zod';

import type { Enums } from '@/types/database';

// Los mensajes son claves de i18n del namespace common; la pantalla los traduce
export const PROPERTY_TYPES = ['apartamento', 'casa', 'cuarto'] as const satisfies readonly Enums<'property_type'>[];

export const CAPACITY_MIN = 1;
export const CAPACITY_MAX = 20;
export const MAX_PHOTOS = 10;

/**
 * Foto del formulario. Las ya guardadas traen su fila (`remote`); las nuevas,
 * solo la uri local que se sube al guardar. La primera es la foto principal.
 */
export type FormPhoto = { key: string; uri: string; remote?: { id: string; url: string; sortOrder: number } };

export const propertySchema = z.object({
  photos: z.array(z.custom<FormPhoto>()).max(MAX_PHOTOS),
  title: z.string().trim().min(1, 'validation.required'),
  description: z.string().trim(),
  type: z.enum(PROPERTY_TYPES),
  capacity: z.number().int().min(CAPACITY_MIN).max(CAPACITY_MAX),
  // Se acepta "285 000" o "285000": cuentan solo los dígitos
  monthlyPrice: z
    .string()
    .refine((value) => value.replace(/\D/g, '').length > 0, 'validation.required')
    .refine((value) => Number(value.replace(/\D/g, '')) > 0, 'validation.positiveAmount'),
  /** Una división por nivel del país, de la más general a la más específica */
  divisions: z
    .array(z.object({ id: z.string(), name: z.string() }).nullable())
    .refine((divisions) => divisions.every(Boolean), 'validation.location'),
  addressLine: z.string().trim(),
  /** Punto exacto en el mapa (opcional): no cambia las divisiones ni la dirección escrita */
  coordinate: z.object({ latitude: z.number(), longitude: z.number() }).nullable(),
  /** Solo en edición: publicada (visible en el catálogo) o pausada */
  published: z.boolean(),
});

export type PropertyForm = z.infer<typeof propertySchema>;

/** Monto del formulario ("285 000") → número */
export const parseAmount = (value: string) => Number(value.replace(/\D/g, ''));
