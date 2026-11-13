import { useTranslation } from 'react-i18next';

/**
 * Traduce el mensaje de error de un campo. Los esquemas de zod usan claves de
 * i18n del namespace common como mensaje (ej. 'validation.required').
 */
export function useFieldError() {
  const { t } = useTranslation();

  return (message?: string, params?: Record<string, unknown>) =>
    message ? t(message as 'validation.required', params) : undefined;
}
