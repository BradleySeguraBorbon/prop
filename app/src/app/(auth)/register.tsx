import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Checkbox, Header, Screen, Text, TextField } from '@/components/ui';
import { CheckEmail } from '@/features/auth/components/CheckEmail';
import { GoogleButton } from '@/features/auth/components/GoogleButton';
import { LegalText } from '@/features/auth/components/LegalText';
import { PhoneField, ProfileFields } from '@/features/auth/components/ProfileFields';
import { useRegister } from '@/features/auth/hooks/useRegister';
import { PASSWORD_MIN, registerSchema, type RegisterForm } from '@/features/auth/schemas';
import { useFieldError } from '@/lib/forms';
import { useTheme } from '@/theme';

// Registro (mockup 4. Login/prop_registro), con gestor como tercer rol.
export default function Register() {
  const { t } = useTranslation('auth');
  const { colors } = useTheme();
  const fieldError = useFieldError();
  const { register, error, sentTo } = useRegister();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'inquilino',
      name: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const header = <Header title={t('register.title')} fallbackHref="/welcome" />;

  if (sentTo) {
    return (
      <Screen surface="card" header={header}>
        <CheckEmail email={sentTo} />
      </Screen>
    );
  }

  return (
    <Screen surface="card" scroll header={header} style={styles.content}>
      <ProfileFields control={control} />

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('register.email')}
            placeholder={t('register.emailPlaceholder')}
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

      <PhoneField control={control} />

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('register.password')}
            placeholder={t('register.passwordPlaceholder')}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            error={fieldError(errors.password?.message, { min: PASSWORD_MIN })}
          />
        )}
      />

      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('register.confirmPassword')}
            placeholder={t('register.confirmPasswordPlaceholder')}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            error={fieldError(errors.confirmPassword?.message)}
          />
        )}
      />

      <Controller
        control={control}
        name="acceptTerms"
        render={({ field: { onChange, value } }) => (
          <Checkbox
            checked={value}
            onChange={onChange}
            error={fieldError(errors.acceptTerms?.message)}
            label={
              <LegalText
                i18nKey="register.acceptTerms"
                color={colors.text.secondary}
                linkColor={colors.brand[500]}
                variant="body"
              />
            }
          />
        )}
      />

      {error ? (
        <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <Button label={t('register.submit')} loading={isSubmitting} onPress={handleSubmit(register)} />

      <GoogleButton dividerLabel={t('register.orRegisterWith')} label={t('register.google')} />

      <Text variant="body" color={colors.text.secondary} style={styles.footer}>
        {t('register.haveAccount')}{' '}
        <Text
          variant="body"
          weight="semibold"
          color={colors.brand[500]}
          accessibilityRole="link"
          onPress={() => router.replace('/login')}
        >
          {t('register.signIn')}
        </Text>
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  footer: { textAlign: 'center', marginTop: 4 },
});
