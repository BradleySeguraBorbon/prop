import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { EmptyState, IconCircleCheck, Screen } from '@/components/ui';
import { useConfirmEmail } from '@/features/auth/hooks/useConfirmEmail';
import { useTheme } from '@/theme';

// Correo confirmado (sin mockup). Se abre con el enlace del registro: prop://confirm-email?code=...
export default function ConfirmEmail() {
  const { t } = useTranslation('auth');
  const { colors } = useTheme();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const state = useConfirmEmail(code);

  if (state === 'checking') {
    return (
      <Screen surface="card">
        <View style={styles.center} accessibilityLabel={t('confirm.checking')}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      </Screen>
    );
  }

  // Con la sesión iniciada la app entra directo; sin ella, se pide iniciar sesión
  const signedIn = state === 'signedIn';

  return (
    <Screen surface="card">
      <EmptyState
        icon={IconCircleCheck}
        title={t('confirm.title')}
        message={t(signedIn ? 'confirm.signedIn.body' : 'confirm.login.body')}
        action={{
          label: t(signedIn ? 'confirm.signedIn.action' : 'confirm.login.action'),
          onPress: () => router.replace(signedIn ? '/' : '/login'),
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
