import { useTranslation } from 'react-i18next';

import { ComingSoon } from '@/components/ui';

// PROVISIONAL: contrato activo del inquilino, ver app/README.md
export default function Contract() {
  const { t } = useTranslation();
  return <ComingSoon title={t('tabs.contract')} />;
}
