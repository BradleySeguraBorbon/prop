import { useTranslation } from 'react-i18next';

import { ComingSoon } from '@/components/ui';

// PROVISIONAL: notificaciones, ver app/README.md
export default function Notifications() {
  const { t } = useTranslation();
  return <ComingSoon title={t('tabs.notifications')} />;
}
