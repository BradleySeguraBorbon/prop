import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, IconMailCheck, Text } from '@/components/ui';
import { useTheme } from '@/theme';

// Confirmación tras registrarse: la cuenta existe, pero no hay sesión hasta confirmar el correo
export function CheckEmail({ email }: { email: string }) {
  const { t } = useTranslation('auth');
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.icon, { backgroundColor: colors.brand[50] }]}>
        <IconMailCheck size={40} color={colors.brand[500]} />
      </View>
      <Text variant="h1" style={styles.center}>
        {t('register.checkEmail.title')}
      </Text>
      <Text variant="bodyLarge" color={colors.text.secondary} style={styles.center}>
        {t('register.checkEmail.body', { email })}
      </Text>
      <Button label={t('register.checkEmail.backToLogin')} onPress={() => router.replace('/login')} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  icon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  center: { textAlign: 'center' },
  button: { alignSelf: 'stretch', marginTop: 16 },
});
