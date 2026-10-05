import { z } from 'zod';

import { Constants } from '@/types/database';

// Los mensajes son claves de i18n del namespace common; la pantalla los traduce.
// Los límites son los mismos que exige la base (migración ticket_details).
export const TICKET_TITLE_MAX = 60;
export const TICKET_TEXT_MAX = 280;
export const TICKET_MAX_PHOTOS = 5;

export const TICKET_CATEGORIES = Constants.public.Enums.ticket_category;
export const TICKET_PRIORITIES = Constants.public.Enums.ticket_priority;
export const TICKET_STATUSES = Constants.public.Enums.ticket_status;

/** Crear o editar los datos del ticket. Las fotos son uris locales nuevas */
export const ticketSchema = z.object({
  title: z.string().trim().min(1, 'validation.required').max(TICKET_TITLE_MAX, 'validation.maxLength'),
  category: z.enum(TICKET_CATEGORIES),
  priority: z.enum(TICKET_PRIORITIES),
  description: z.string().trim().max(TICKET_TEXT_MAX, 'validation.maxLength'),
  photos: z.array(z.string()),
});

export type TicketForm = z.infer<typeof ticketSchema>;

/** Registrar avance (dueño y gestores) o responder (inquilino, solo mensaje y fotos) */
export const progressSchema = z.object({
  status: z.enum(TICKET_STATUSES),
  /** '' es "Sin responsable" */
  assigneeId: z.string(),
  scheduledFor: z.string().nullable(),
  body: z.string().trim().max(TICKET_TEXT_MAX, 'validation.maxLength'),
  photos: z.array(z.string()).max(TICKET_MAX_PHOTOS),
});

export type ProgressForm = z.infer<typeof progressSchema>;
