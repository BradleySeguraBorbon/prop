import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Header, Screen, Text, TextField } from '@/components/ui';
import { CheckEmail } from '@/features/auth/components/CheckEmail';
import { useForgotPassword } from '@/features/auth/hooks/useForgotPassword';
import { forgotPasswordSchema, type ForgotPasswordForm } from '@/features/auth/schemas';
import { useFieldError } from '@/lib/forms';
import { useTheme } from '@/theme';

// Pedir el enlace para recuperar la contraseña (sin mockup; sigue el estilo del login)
export default function ForgotPassword() {
  const { t } = useTranslation('auth');
  const { colors } = useTheme();
  const fieldError = useFieldError();
  const { sendLink, error, sentTo } = useForgotPassword();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  return (
    <Screen
      surface="card"
      scroll
      header={<Header title={t('forgot.title')} fallbackHref="/login" />}
      style={styles.content}
    >
      {sentTo ? (
        <CheckEmail email={sentTo} title={t('forgot.sent.title')} body={t('forgot.sent.body', { email: sentTo })} />
      ) : (
        <>
          <View style={styles.intro}>
            <Text variant="h1">{t('forgot.heading')}</Text>
            <Text variant="body" color={colors.text.secondary}>
              {t('forgot.subtitle')}
            </Text>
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
                onSubmitEditing={handleSubmit(sendLink)}
                error={fieldError(errors.email?.message)}
              />
            )}
          />

          {error ? (
            <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Button label={t('forgot.submit')} loading={isSubmitting} onPress={handleSubmit(sendLink)} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  intro: { gap: 4, marginBottom: 8 },
});
