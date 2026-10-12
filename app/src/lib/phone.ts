import { z } from 'zod';

/** Código de Costa Rica: el único país por ahora. El campo lo muestra como prefijo fijo */
export const PHONE_PREFIX = '+506';

const digits = (value: string) => value.replace(/\D/g, '');

/** Se acepta "8888 8888" o "88888888": cuentan solo los dígitos. El mensaje es clave de common */
export const phoneSchema = z.string().refine((value) => digits(value).length === 8, 'validation.invalidPhone');

/** Del campo a la base: "8888 8888" → "+50688888888" */
export function toStoredPhone(local: string) {
  return PHONE_PREFIX + digits(local);
}

/** De la base al campo: "+50688888888" → "8888 8888" */
export function toLocalPhone(stored: string | null) {
  if (!stored) return '';
  const local = stored.startsWith(PHONE_PREFIX) ? stored.slice(PHONE_PREFIX.length) : stored;
  return local.length === 8 ? `${local.slice(0, 4)} ${local.slice(4)}` : local;
}

/** Para mostrar: "+506 8888 8888" */
export function formatPhone(stored: string | null) {
  return stored ? `${PHONE_PREFIX} ${toLocalPhone(stored)}` : '';
}
