import 'i18next';

import type auth from '@/features/auth/i18n/es.json';
import type contracts from '@/features/contracts/i18n/es.json';
import type home from '@/features/home/i18n/es.json';

import type common from './common.es.json';

// Claves tipadas: t('clave.inexistente') falla en el typecheck. El español es la referencia.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: typeof common;
      auth: typeof auth;
      contracts: typeof contracts;
      home: typeof home;
    };
  }
}
