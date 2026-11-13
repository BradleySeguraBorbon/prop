import { Controller, useFormState, useWatch, type Control, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { IconBuilding, IconSearch, IconTool, SegmentedControl, Text, TextField } from '@/components/ui';
import { useFieldError } from '@/lib/forms';
import { formatPhoneInput } from '@/lib/phone';
import { useTheme } from '@/theme';

import { REGISTER_ROLES, type ProfileForm } from '../schemas';

const ROLE_ICONS = { inquilino: IconSearch, propietario: IconBuilding, gestor: IconTool };

type ProfileFieldsProps<T extends ProfileForm & FieldValues> = {
  control: Control<T>;
};

/**
 * Rol, nombre, apellido y teléfono (mockup 4. Login/prop_registro). Los comparten el registro
 * y completar el perfil tras entrar con Google; cada formulario agrega sus propios campos.
 */
export function ProfileFields<T extends ProfileForm & FieldValues>(props: ProfileFieldsProps<T>) {
  // Los campos son los de ProfileForm, presentes en cualquier T
  const control = props.control as unknown as Control<ProfileForm>;
  const { t } = useTranslation('auth');
  const { colors } = useTheme();
  const fieldError = useFieldError();
  const { errors } = useFormState({ control });
  const role = useWatch({ control, name: 'role' });

  return (
    <>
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
    </>
  );
}

/** Teléfono +506; va aparte porque en el registro queda después del correo */
export function PhoneField<T extends ProfileForm & FieldValues>(props: ProfileFieldsProps<T>) {
  const control = props.control as unknown as Control<ProfileForm>;
  const { t } = useTranslation('auth');
  const fieldError = useFieldError();
  const { errors } = useFormState({ control });

  return (
    <Controller
      control={control}
      name="phone"
      render={({ field: { onChange, onBlur, value } }) => (
        <TextField
          label={t('register.phone')}
          prefix={t('register.phonePrefix')}
          placeholder={t('register.phonePlaceholder')}
          value={value}
          onChangeText={(text) => onChange(formatPhoneInput(text))}
          onBlur={onBlur}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          error={fieldError(errors.phone?.message)}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
});
