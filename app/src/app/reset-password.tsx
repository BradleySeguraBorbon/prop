import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button, EmptyState, IconAlertCircle, Screen, Text, TextField } from '@/components/ui';
import { useResetPassword } from '@/features/auth/hooks/useResetPassword';
import { resetPasswordSchema, type ResetPasswordForm } from '@/features/auth/schemas';
import { useFieldError } from '@/lib/forms';
import { useTheme } from '@/theme';

// Nueva contraseña (sin mockup). Se abre con el enlace del correo: prop://reset-password?code=...
export default function ResetPassword() {
  const { t } = useTranslation('auth');
  const { colors } = useTheme();
  const fieldError = useFieldError();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { state, error, save, cancel } = useResetPassword(code);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  async function submit(form: ResetPasswordForm) {
    // Con la contraseña guardada la sesión sigue abierta: se entra directo a la app
    if (await save(form)) router.replace('/');
  }

  async function leave() {
    await cancel();
    router.replace('/login');
  }

  // La sesión de recuperación bloquea las rutas de (auth): se cierra antes de pedir otro enlace
  async function requestAnother() {
    await cancel();
    router.replace('/forgot-password');
  }

  if (state === 'checking') {
    return (
      <Screen surface="card">
        <View style={styles.center} accessibilityLabel={t('reset.checking')}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      </Screen>
    );
  }

  if (state === 'invalid') {
    return (
      <Screen surface="card">
        <EmptyState
          icon={IconAlertCircle}
          title={t('reset.invalid.title')}
          message={t('reset.invalid.body')}
          action={{ label: t('reset.invalid.action'), onPress: requestAnother }}
        />
      </Screen>
    );
  }

  return (
    <Screen surface="card" scroll style={styles.content}>
      <View style={styles.intro}>
        <Text variant="h1">{t('reset.heading')}</Text>
        <Text variant="body" color={colors.text.secondary}>
          {t('reset.subtitle')}
        </Text>
      </View>

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('reset.password')}
            placeholder={t('register.passwordPlaceholder')}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            error={fieldError(errors.password?.message)}
          />
        )}
      />

      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('reset.confirmPassword')}
            placeholder={t('register.confirmPasswordPlaceholder')}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={handleSubmit(submit)}
            error={fieldError(errors.confirmPassword?.message)}
          />
        )}
      />

      {error ? (
        <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <Button label={t('reset.submit')} loading={isSubmitting} onPress={handleSubmit(submit)} />
      <Button label={t('reset.cancel')} variant="text" onPress={leave} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { gap: 16 },
  intro: { gap: 4, marginBottom: 8 },
});
