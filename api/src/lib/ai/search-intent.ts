import { z } from 'zod';

/** Lo que el modelo extrae del texto libre; todo opcional, solo lo que el usuario dijo */
export const searchIntentSchema = z.object({
  types: z.array(z.enum(['cuarto', 'apartamento', 'casa'])).optional().describe('Tipos de propiedad pedidos'),
  minPrice: z.number().nonnegative().optional().describe('Precio mensual mínimo en colones'),
  maxPrice: z.number().nonnegative().optional().describe('Precio mensual máximo en colones'),
  minCapacity: z.number().int().positive().optional().describe('Personas que deben caber'),
  place: z
    .string()
    .optional()
    .describe('Lugar mencionado (provincia, cantón, distrito, barrio o sitio de referencia), sin palabras como "cerca de"'),
});

export type SearchIntent = z.infer<typeof searchIntentSchema>;
