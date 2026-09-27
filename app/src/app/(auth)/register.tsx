import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  Button,
  Checkbox,
  Header,
  IconBuilding,
  IconSearch,
  IconTool,
  Screen,
  SegmentedControl,
  Text,
  TextField,
} from '@/components/ui';
import { CheckEmail } from '@/features/auth/components/CheckEmail';
import { LegalText } from '@/features/auth/components/LegalText';
import { useRegister } from '@/features/auth/hooks/useRegister';
import { PASSWORD_MIN, REGISTER_ROLES, registerSchema, type RegisterForm } from '@/features/auth/schemas';
import { useFieldError } from '@/lib/forms';
import { useTheme } from '@/theme';

const ROLE_ICONS = { inquilino: IconSearch, propietario: IconBuilding, gestor: IconTool };

// Registro (mockup 4. Login/prop_registro), con gestor como tercer rol.
// Google llega en su propia etapa (ver docs/roadmap-app.md).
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

  const role = useWatch({ control, name: 'role' });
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
      <View style={styles.group}>
        <Text variant="bodySmall" weight="medium" color={colors.text.secondary}>
          {t('register.roleQuestion')}
        </Text>
        <Controller
          control={control}
          name="role"
          render={({ field: { onChange, value } }) => (
            <SegmentedControl
              options={REGISTER_ROLES.map((option) => ({
                value: option,
                label: t(`roles.${option}`, { ns: 'common' }),
                icon: ROLE_ICONS[option],
              }))}
              value={value}
              onChange={onChange}
            />
          )}
        />
        <Text variant="bodySmall" color={colors.text.secondary}>
          {t(`register.roleHelp.${role}`)}
        </Text>
      </View>

      <View style={styles.row}>
        <View style={styles.half}>
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label={t('register.name')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoComplete="given-name"
                textContentType="givenName"
                error={fieldError(errors.name?.message)}
              />
            )}
          />
        </View>
        <View style={styles.half}>
          <Controller
            control={control}
            name="lastName"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label={t('register.lastName')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoComplete="family-name"
                textContentType="familyName"
                error={fieldError(errors.lastName?.message)}
              />
            )}
          />
        </View>
      </View>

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

      <Controller
        control={control}
        name="phone"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('register.phone')}
            prefix={t('register.phonePrefix')}
            placeholder={t('register.phonePlaceholder')}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            maxLength={9}
            error={fieldError(errors.phone?.message)}
          />
        )}
      />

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
  group: { gap: 8 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  footer: { textAlign: 'center', marginTop: 4 },
});
