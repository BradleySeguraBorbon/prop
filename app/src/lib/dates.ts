/**
 * Fechas de calendario (columnas `date` de la base, "YYYY-MM-DD").
 * Se manejan en hora local: la base guarda días, no instantes, y
 * `new Date('YYYY-MM-DD')` los interpretaría como medianoche UTC.
 */

const pad = (value: number) => String(value).padStart(2, '0');

/** Date local → "YYYY-MM-DD" */
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "YYYY-MM-DD" → Date local a medianoche */
export function parseISODate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Hoy a medianoche, en hora local */
export function today(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Días completos de `from` a `to` (negativo si `to` es anterior) */
export function daysBetween(from: Date, to: Date): number {
  // Math.round absorbe la hora de diferencia en los cambios de horario
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

/** "YYYY-MM" del mes al que pertenece la fecha */
export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}
