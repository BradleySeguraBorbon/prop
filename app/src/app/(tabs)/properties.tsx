import { useTranslation } from 'react-i18next';

import { ComingSoon } from '@/components/ui';

// PROVISIONAL: panel de propiedades (propietario y gestor), ver app/README.md
export default function Properties() {
  const { t } = useTranslation();
  return <ComingSoon title={t('tabs.properties')} />;
}
