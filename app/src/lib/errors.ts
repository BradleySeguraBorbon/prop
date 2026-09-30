import i18n from '@/lib/i18n';

type DbError = { message?: string; details?: string | null };

const isDbError = (error: unknown): error is DbError => typeof error === 'object' && error !== null;

/**
 * Traduce un error de la base o de la API. Ambas lanzan un código en MAYÚSCULAS
 * (error.message) con sus datos en JSON (error.details); ver README raíz.
 * Un código sin traducción, o algo que no es un error de la base, cae en el error genérico.
 */
export function translateError(reason: unknown): string {
  const error = isDbError(reason) ? reason : null;
  const code = typeof error?.message === 'string' ? error.message : '';

  // La API no respondió (ver lib/api.ts): mismo mensaje que el login sin conexión
  if (code === 'NETWORK') {
    return i18n.t('errors.network');
  }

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
