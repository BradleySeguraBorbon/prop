import i18n from '@/lib/i18n';

type DbError = { message?: string; details?: string | null };

/**
 * Traduce un error de la base. Las funciones lanzan un código en MAYÚSCULAS
 * (error.message) con sus datos en JSON (error.details); ver README raíz.
 * Un código sin traducción cae en el error genérico.
 */
export function translateError(error: DbError | null | undefined): string {
  const code = error?.message ?? '';
  const key = `errors.${code}`;

  if (!/^[A-Z_]+$/.test(code) || !i18n.exists(key, { ns: 'common' })) {
    return i18n.t('errors.generic');
  }

  let params: Record<string, unknown> = {};
  try {
    params = error?.details ? JSON.parse(error.details) : {};
  } catch {
    // details sin JSON: se traduce sin parámetros
  }

  return i18n.t(key as 'errors.generic', params);
}
