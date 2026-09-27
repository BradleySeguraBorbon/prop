import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useSignOut } from '@/features/auth/hooks/useSignOut';
import { useTheme } from '@/theme';

// PROVISIONAL (etapa 2): confirma la sesión y el rol. Se reemplaza por el inicio de cada rol.
export default function Home() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { session, profile } = useAuth();
  const { signOut, isSigningOut } = useSignOut();

  return (
    <Screen style={styles.content}>
      <Text variant="h1">{profile ? `${profile.name} ${profile.last_name}` : session?.user.email}</Text>
      {profile ? (
        <Text variant="bodyLarge" color={colors.text.secondary}>
          {t(`roles.${profile.role}`)}
        </Text>
      ) : null}
      <Button label={t('actions.signOut')} variant="secondary" loading={isSigningOut} onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, justifyContent: 'center' },
});
