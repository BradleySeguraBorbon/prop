import { useTranslation } from 'react-i18next';

import { parseISODate } from './dates';

/**
 * Montos y fechas con Intl según el idioma activo (ver "Languages" en docs/app/architecture.md).
 * Las fechas aceptan un Date o una fecha de la base ("YYYY-MM-DD").
 */
export function useFormatters() {
  const { i18n } = useTranslation();
  const locale = i18n.language;

  const toDate = (value: Date | string) => (typeof value === 'string' ? parseISODate(value) : value);

  return {
    /**
     * Colones sin decimales: ₡220 000 / ₡220,000. El símbolo se agrega aquí: con
     * style 'currency', Hermes en Android muestra "CRC" o "₡" según los datos del teléfono.
     */
    currency: (amount: number) => `₡${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(amount)}`,

    /**
     * Colones abreviados para espacios chicos (marcadores del mapa): ₡220k, ₡1,2M.
     * Se arma a mano: la notación compacta de Intl no es confiable en Hermes.
     */
    compactCurrency: (amount: number) => {
      const number = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
      if (amount >= 1_000_000) return `₡${number(amount / 1_000_000)}M`;
      if (amount >= 1_000) return `₡${number(Math.round(amount / 1_000))}k`;
      return `₡${number(amount)}`;
    },

    /** Día y mes: "5 de septiembre" / "September 5" */
    dayMonth: (value: Date | string) =>
      new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(toDate(value)),

    /** Día y mes abreviado: "5 sept" / "Sep 5" */
    shortDate: (value: Date | string) =>
      new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(toDate(value)),

    /** Día, mes abreviado y año: "5 sept 2026" / "Sep 5, 2026" */
    mediumDate: (value: Date | string) =>
      new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(toDate(value)),

    /** Día, mes y año completos: "12 de septiembre de 2026" / "September 12, 2026" */
    longDate: (value: Date | string) =>
      new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(toDate(value)),

    /** Mes abreviado y año: "ene 2026" / "Jan 2026" */
    shortMonthYear: (value: Date | string) =>
      new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(toDate(value)),

    /** Mes y año de un "YYYY-MM": "julio de 2026" / "July 2026" */
    month: (yearMonth: string) =>
      new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(parseISODate(`${yearMonth}-01`)),

    /** Hora del día: "9:00 a.m." / "9:00 AM". Recibe un Date ya construido (ej. `new Date(fila.created_at)`): nunca un string, parseISODate no entiende timestamptz */
    time: (value: Date) => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(value),
  };
}
