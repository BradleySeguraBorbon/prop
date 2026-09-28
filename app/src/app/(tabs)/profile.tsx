import { useTranslation } from 'react-i18next';

import { Button, ComingSoon } from '@/components/ui';
import { useSignOut } from '@/features/auth/hooks/useSignOut';

// PROVISIONAL: perfil. Mientras tanto, aquí vive cerrar sesión
export default function Profile() {
  const { t } = useTranslation();
  const { signOut, isSigningOut } = useSignOut();

  return (
    <ComingSoon title={t('tabs.profile')}>
      <Button label={t('actions.signOut')} variant="secondary" loading={isSigningOut} onPress={signOut} />
    </ComingSoon>
  );
}
