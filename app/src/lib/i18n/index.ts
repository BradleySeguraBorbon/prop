import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import authEn from '@/features/auth/i18n/en.json';
import authEs from '@/features/auth/i18n/es.json';
import contractsEn from '@/features/contracts/i18n/en.json';
import contractsEs from '@/features/contracts/i18n/es.json';
import discoveryEn from '@/features/discovery/i18n/en.json';
import discoveryEs from '@/features/discovery/i18n/es.json';
import homeEn from '@/features/home/i18n/en.json';
import homeEs from '@/features/home/i18n/es.json';
import managersEn from '@/features/managers/i18n/en.json';
import managersEs from '@/features/managers/i18n/es.json';
import notificationsEn from '@/features/notifications/i18n/en.json';
import notificationsEs from '@/features/notifications/i18n/es.json';
import paymentsEn from '@/features/payments/i18n/en.json';
import paymentsEs from '@/features/payments/i18n/es.json';
import profileEn from '@/features/profile/i18n/en.json';
import profileEs from '@/features/profile/i18n/es.json';
import propertiesEn from '@/features/properties/i18n/en.json';
import propertiesEs from '@/features/properties/i18n/es.json';
import reviewsEn from '@/features/reviews/i18n/en.json';
import reviewsEs from '@/features/reviews/i18n/es.json';
import subscriptionsEn from '@/features/subscriptions/i18n/en.json';
import subscriptionsEs from '@/features/subscriptions/i18n/es.json';
import ticketsEn from '@/features/tickets/i18n/en.json';
import ticketsEs from '@/features/tickets/i18n/es.json';

import commonEn from './common.en.json';
import commonEs from './common.es.json';

export const SUPPORTED_LANGUAGES = ['es', 'en'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'es';

/**
 * Registro explícito de namespaces: una feature nueva agrega aquí su línea
 * en ambos idiomas (y su tipo en i18next.d.ts).
 */
export const resources = {
  es: { common: commonEs, auth: authEs, contracts: contractsEs, discovery: discoveryEs, home: homeEs, managers: managersEs, notifications: notificationsEs, payments: paymentsEs, profile: profileEs, properties: propertiesEs, reviews: reviewsEs, subscriptions: subscriptionsEs, tickets: ticketsEs },
  en: { common: commonEn, auth: authEn, contracts: contractsEn, discovery: discoveryEn, home: homeEn, managers: managersEn, notifications: notificationsEn, payments: paymentsEn, profile: profileEn, properties: propertiesEn, reviews: reviewsEn, subscriptions: subscriptionsEn, tickets: ticketsEn },
} as const;

// Idioma del teléfono si está soportado; si no, español
export function deviceLanguage(): Language {
  const code = getLocales()[0]?.languageCode;
  return SUPPORTED_LANGUAGES.find((language) => language === code) ?? DEFAULT_LANGUAGE;
}

// Patrón oficial de react-i18next: se configura la instancia por defecto
// eslint-disable-next-line import/no-named-as-default-member
i18n.use(initReactI18next).init({
  resources,
  // Arranca en el del teléfono; la preferencia guardada se aplica antes de ocultar el splash (language.ts)
  lng: deviceLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  defaultNS: 'common',
  ns: ['common', 'auth', 'contracts', 'discovery', 'home', 'managers', 'notifications', 'payments', 'profile', 'properties', 'reviews', 'subscriptions', 'tickets'],
  interpolation: { escapeValue: false }, // React ya escapa
});

export default i18n;
