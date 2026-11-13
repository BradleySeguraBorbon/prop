import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { PhoneField, ProfileFields } from '@/features/auth/components/ProfileFields';
import { useCompleteProfile } from '@/features/auth/hooks/useCompleteProfile';
import { useSignOut } from '@/features/auth/hooks/useSignOut';
import { profileSchema, type ProfileForm } from '@/features/auth/schemas';
import { getGoogleNames } from '@/lib/google';
import { useTheme } from '@/theme';

// Completar el perfil tras entrar con Google por primera vez (sin mockup propio: es el formulario de
// 4. Login/prop_registro sin correo ni contraseña). Nombre y apellido llegan precargados de Google.
export default function CompleteProfile() {
  const { t } = useTranslation(['auth', 'common']);
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { completeProfile, error } = useCompleteProfile();
  const { signOut, isSigningOut } = useSignOut();
  const googleNames = getGoogleNames();

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      role: 'inquilino',
      name: googleNames.name ?? profile?.name ?? '',
      lastName: googleNames.lastName ?? profile?.last_name ?? '',
      phone: '',
    },
  });

  return (
    <Screen surface="card" scroll style={styles.content}>
      {/* Sin encabezado de barra: no hay a dónde volver, y el título largo no cabe centrado */}
      <View style={styles.intro}>
        <Text variant="h1" accessibilityRole="header">
          {t('auth:completeProfile.title')}
        </Text>
        <Text variant="body" color={colors.text.secondary}>
          {t('auth:completeProfile.subtitle')}
        </Text>
      </View>

      <ProfileFields control={control} />
      <PhoneField control={control} />

      {error ? (
        <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <View style={styles.actions}>
        <Button
          label={t('auth:completeProfile.submit')}
          loading={isSubmitting}
          onPress={handleSubmit(completeProfile)}
        />
        <Button
          label={t('common:actions.signOut')}
          variant="text"
          loading={isSigningOut}
          onPress={signOut}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  intro: { gap: 4, marginBottom: 8 },
  actions: { gap: 8, marginTop: 4 },
});
