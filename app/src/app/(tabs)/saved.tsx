import { useTranslation } from 'react-i18next';

import { ComingSoon } from '@/components/ui';

// PROVISIONAL: propiedades guardadas del inquilino sin contrato, ver app/README.md
export default function Saved() {
  const { t } = useTranslation();
  return <ComingSoon title={t('tabs.saved')} />;
}
