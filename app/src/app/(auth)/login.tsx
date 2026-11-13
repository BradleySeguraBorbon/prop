import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Header, Screen, Text, TextField } from '@/components/ui';
import { GoogleButton } from '@/features/auth/components/GoogleButton';
import { useLogin } from '@/features/auth/hooks/useLogin';
import { loginSchema, type LoginForm } from '@/features/auth/schemas';
import { useFieldError } from '@/lib/forms';
import { useTheme } from '@/theme';

// Inicio de sesión (mockup 4. Login/prop_login).
export default function Login() {
  const { t } = useTranslation('auth');
  const { colors } = useTheme();
  const fieldError = useFieldError();
  const { login, error } = useLogin();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  return (
    <Screen
      surface="card"
      scroll
      header={<Header title={t('login.title')} fallbackHref="/welcome" />}
      style={styles.content}
    >
      <View style={styles.intro}>
        <Text variant="body" color={colors.text.secondary}>
          {t('login.heading')}
        </Text>
        <Text variant="h1">{t('login.subtitle')}</Text>
      </View>

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('login.email')}
            placeholder={t('login.emailPlaceholder')}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            error={fieldError(errors.email?.message)}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('login.password')}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            onSubmitEditing={handleSubmit(login)}
            error={fieldError(errors.password?.message)}
          />
        )}
      />

      <Text
        variant="bodySmall"
        weight="medium"
        color={colors.brand[500]}
        accessibilityRole="link"
        onPress={() => router.push('/forgot-password')}
        style={styles.forgot}
      >
        {t('login.forgotPassword')}
      </Text>

      {error ? (
        <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <Button label={t('login.submit')} loading={isSubmitting} onPress={handleSubmit(login)} style={styles.submit} />

      <GoogleButton dividerLabel={t('login.orContinueWith')} label={t('login.google')} />

      <Text variant="body" color={colors.text.secondary} style={styles.footer}>
        {t('login.noAccount')}{' '}
        <Text
          variant="body"
          weight="semibold"
          color={colors.brand[500]}
          accessibilityRole="link"
          onPress={() => router.replace('/register')}
        >
          {t('login.createAccount')}
        </Text>
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  intro: { gap: 2, marginBottom: 8 },
  forgot: { alignSelf: 'flex-end' },
  submit: { marginTop: 8 },
  footer: { textAlign: 'center', marginTop: 8 },
});
