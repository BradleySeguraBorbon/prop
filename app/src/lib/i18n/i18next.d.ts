import 'i18next';

import type auth from '@/features/auth/i18n/es.json';
import type contracts from '@/features/contracts/i18n/es.json';
import type discovery from '@/features/discovery/i18n/es.json';
import type home from '@/features/home/i18n/es.json';
import type managers from '@/features/managers/i18n/es.json';
import type payments from '@/features/payments/i18n/es.json';
import type properties from '@/features/properties/i18n/es.json';
import type reviews from '@/features/reviews/i18n/es.json';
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
      payments: typeof payments;
      properties: typeof properties;
      reviews: typeof reviews;
      tickets: typeof tickets;
    };
  }
}
