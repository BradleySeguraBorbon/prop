import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Button, Header, IconCrown, IconLanguage, IconUserEdit, Screen } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useSignOut } from '@/features/auth/hooks/useSignOut';
import { readLanguagePreference, setLanguagePreference, type LanguagePreference } from '@/lib/i18n/language';

import { LanguageSheet } from './LanguageSheet';
import { MenuGroup, MenuRow } from './MenuRow';

/**
 * Ajustes (mockup prop_ajustes): cuenta, idioma y cerrar sesión. Cambiar contraseña,
 * moneda y eliminar la cuenta quedan fuera por ahora (ver app/README.md).
 */
export function SettingsScreen() {
  const { t } = useTranslation('profile');
  const { profile } = useAuth();
  const { signOut, isSigningOut } = useSignOut();
  const [language, setLanguage] = useState<LanguagePreference>('system');
  const [languageOpen, setLanguageOpen] = useState(false);

  useEffect(() => {
    readLanguagePreference().then(setLanguage);
  }, []);

  async function changeLanguage(preference: LanguagePreference) {
    setLanguage(preference);
    setLanguageOpen(false);
    await setLanguagePreference(preference);
  }

  return (
    <Screen scroll header={<Header title={t('settings.title')} fallbackHref="/profile" />} style={styles.content}>
      <MenuGroup title={t('settings.account')}>
        <MenuRow icon={IconUserEdit} label={t('settings.editProfile')} onPress={() => router.push('/profile/edit')} />
        {/* Planes se conecta en la etapa 25 */}
        {profile?.role === 'propietario' ? <MenuRow icon={IconCrown} label={t('settings.plan')} /> : null}
      </MenuGroup>

      <MenuGroup title={t('settings.preferences')}>
        <MenuRow
          icon={IconLanguage}
          label={t('settings.language')}
          value={t(`settings.languages.${language}`)}
          onPress={() => setLanguageOpen(true)}
        />
      </MenuGroup>

      <Button label={t('settings.signOut')} variant="danger" loading={isSigningOut} onPress={signOut} />

      <LanguageSheet visible={languageOpen} value={language} onChange={changeLanguage} onClose={() => setLanguageOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20 },
});
