import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Header, IconCamera, IconInfoCircle, IconLock, Screen, Text, TextField } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useFieldError } from '@/lib/forms';
import { formatPhoneInput, toLocalPhone } from '@/lib/phone';
import { pickProfilePhoto } from '@/lib/photos';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { useSaveProfile } from '../hooks/useSaveProfile';
import { profileSchema, type ProfileForm } from '../schemas';

/**
 * Editar perfil (mockup prop_editar_perfil): foto, nombre, apellido y teléfono.
 * El correo y el tipo de cuenta se muestran, pero no se cambian.
 */
export function EditProfileScreen() {
  const { t } = useTranslation('profile');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const fieldError = useFieldError();
  const { session, profile } = useAuth();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const { save, error } = useSaveProfile(() => router.back());
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: profile?.name ?? '',
      lastName: profile?.last_name ?? '',
      phone: toLocalPhone(profile?.phone ?? null),
    },
  });

  const submit = handleSubmit((values) => save(values, photoUri));

  const header = (
    <Header
      title={t('edit.title')}
      fallbackHref="/profile"
      right={
        isSubmitting ? (
          <ActivityIndicator color={colors.brand[500]} />
        ) : (
          <Pressable accessibilityRole="button" hitSlop={12} onPress={submit}>
            <Text variant="body" weight="semibold" color={colors.text.link}>
              {t('edit.save')}
            </Text>
          </Pressable>
        )
      }
    />
  );

  if (!profile) return <Screen header={header}>{null}</Screen>;

  async function changePhoto() {
    const uri = await pickProfilePhoto();
    if (uri) setPhotoUri(uri);
  }

  return (
    <Screen scroll header={header} style={styles.content}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('edit.changePhoto')} onPress={changePhoto} style={styles.photo}>
        <View>
          <Avatar name={profile.name} lastName={profile.last_name} photoUrl={photoUri ?? profile.profile_photo} size={84} />
          <View style={styles.camera}>
            <IconCamera size={14} color={colors.text.onBrand} />
          </View>
        </View>
        <Text variant="bodySmall" weight="semibold" color={colors.text.link}>
          {t('edit.changePhoto')}
        </Text>
      </Pressable>

      <View style={styles.row}>
        <View style={styles.half}>
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label={t('edit.name')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoComplete="given-name"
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
                label={t('edit.lastName')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoComplete="family-name"
                error={fieldError(errors.lastName?.message)}
              />
            )}
          />
        </View>
      </View>

      <Controller
        control={control}
        name="phone"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('edit.phone')}
            prefix={t('edit.phonePrefix')}
            placeholder={t('edit.phonePlaceholder')}
            value={value}
            onChangeText={(text) => onChange(formatPhoneInput(text))}
            onBlur={onBlur}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            error={fieldError(errors.phone?.message)}
          />
        )}
      />

      <View style={styles.block}>
        <Text variant="caption" weight="medium" color={colors.text.secondary}>
          {t('edit.email')}
        </Text>
        <View style={styles.locked}>
          <Text variant="body" color={colors.text.secondary} numberOfLines={1} style={styles.lockedText}>
            {session?.user.email}
          </Text>
          <IconLock size={16} color={colors.text.muted} />
        </View>
        <Text variant="caption" color={colors.text.muted}>
          {t('edit.emailLocked')}
        </Text>
      </View>

      <View style={styles.block}>
        <Text variant="caption" weight="medium" color={colors.text.secondary}>
          {t('edit.accountType')}
        </Text>
        <Text variant="body" weight="medium">
          {t('edit.role', { role: tCommon(`roles.${profile.role}`).toLowerCase() })}
        </Text>
        <View style={styles.notice}>
          <IconInfoCircle size={16} color={colors.text.onTint} />
          <Text variant="caption" color={colors.text.onTint} style={styles.noticeText}>
            {t('edit.roleNotice')}
          </Text>
        </View>
      </View>

      {error ? (
        <Text variant="bodySmall" color={colors.semantic.danger.solid}>
          {error}
        </Text>
      ) : null}
    </Screen>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    content: { gap: 16 },
    photo: { alignItems: 'center', gap: 8, paddingVertical: 4 },
    camera: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: 28,
      height: 28,
      borderRadius: radii.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.brand[500],
      borderWidth: 2,
      borderColor: colors.surface.card,
    },
    row: { flexDirection: 'row', gap: 10 },
    half: { flex: 1 },
    block: { gap: 6 },
    locked: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 12,
      borderRadius: radii.control,
      backgroundColor: colors.surface.neutralChip,
    },
    lockedText: { flex: 1 },
    notice: {
      flexDirection: 'row',
      gap: 8,
      padding: 10,
      borderRadius: radii.control,
      backgroundColor: colors.brand[50],
    },
    noticeText: { flex: 1 },
  });
