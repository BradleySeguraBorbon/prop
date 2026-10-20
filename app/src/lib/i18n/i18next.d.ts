import 'i18next';

import type auth from '@/features/auth/i18n/es.json';
import type contracts from '@/features/contracts/i18n/es.json';
import type discovery from '@/features/discovery/i18n/es.json';
import type home from '@/features/home/i18n/es.json';
import type managers from '@/features/managers/i18n/es.json';
import type notifications from '@/features/notifications/i18n/es.json';
import type payments from '@/features/payments/i18n/es.json';
import type profile from '@/features/profile/i18n/es.json';
import type properties from '@/features/properties/i18n/es.json';
import type reviews from '@/features/reviews/i18n/es.json';
import type subscriptions from '@/features/subscriptions/i18n/es.json';
import type tickets from '@/features/tickets/i18n/es.json';

import type common from './common.es.json';

// Claves tipadas: t('clave.inexistente') falla en el typecheck. El español es la referencia.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: typeof common;
      auth: typeof auth;
      contracts: typeof contracts;
      discovery: typeof discovery;
      home: typeof home;
      managers: typeof managers;
      notifications: typeof notifications;
      payments: typeof payments;
      profile: typeof profile;
      properties: typeof properties;
      reviews: typeof reviews;
      subscriptions: typeof subscriptions;
      tickets: typeof tickets;
    };
  }
}
