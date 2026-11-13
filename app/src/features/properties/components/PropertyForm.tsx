import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, ChipSelect, Stepper, SwitchRow, Text, TextField, type LatLng } from '@/components/ui';
import { useFieldError } from '@/lib/forms';
import { useTheme } from '@/theme';

import { DEFAULT_COUNTRY } from '../divisions';
import { CAPACITY_MAX, CAPACITY_MIN, PROPERTY_TYPES, propertySchema, type PropertyForm as FormValues } from '../schemas';
import { fetchSuggestedAddress } from '../geocoding';
import { LocationFields } from './LocationFields';
import { LocationPickerField } from './LocationPickerField';
import { PhotoPicker } from './PhotoPicker';

type PropertyFormProps = {
  defaultValues: FormValues;
  submitLabel: string;
  /**
   * Edición: muestra el interruptor de publicación. `occupied` lo bloquea,
   * porque una propiedad con inquilino no se publica ni se pausa desde aquí.
   */
  publication?: { occupied: boolean };
  /** Error del guardado, ya traducido */
  error: string | null;
  onSubmit: (values: FormValues) => Promise<void>;
};

// Formulario de publicar y de editar propiedad (mismos campos; editar suma el estado de publicación)
export function PropertyForm({ defaultValues, submitLabel, publication, error, onSubmit }: PropertyFormProps) {
  const { t } = useTranslation('properties');
  const { colors } = useTheme();
  const fieldError = useFieldError();

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(propertySchema), defaultValues });

  // El mapa va primero en la ubicación: al marcar el punto, si la dirección está vacía se sugiere
  // la del mapa. Si ya hay texto, o la consulta falla, no se toca nada: la dirección es opcional
  // y el propietario la puede escribir o corregir.
  async function suggestAddress({ latitude, longitude }: LatLng) {
    if (getValues('addressLine').trim()) return;
    try {
      const address = await fetchSuggestedAddress(latitude, longitude);
      // Mientras esperaba, pudo escribir la suya
      if (address && !getValues('addressLine').trim()) setValue('addressLine', address.slice(0, 300), { shouldDirty: true });
    } catch {
      // Sin sugerencia: el campo queda como estaba
    }
  }

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="photos"
        render={({ field: { value, onChange } }) => <PhotoPicker value={value} onChange={onChange} />}
      />

      <Controller
        control={control}
        name="title"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('form.title')}
            placeholder={t('form.titlePlaceholder')}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            maxLength={80}
            error={fieldError(errors.title?.message)}
          />
        )}
      />

      <Controller
        control={control}
        name="description"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('form.description')}
            placeholder={t('form.descriptionPlaceholder')}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            multiline
            numberOfLines={4}
            maxLength={1500}
            style={styles.multiline}
          />
        )}
      />

      <Controller
        control={control}
        name="type"
        render={({ field: { value, onChange } }) => (
          <ChipSelect
            label={t('form.type')}
            value={value}
            onChange={onChange}
            options={PROPERTY_TYPES.map((type) => ({ value: type, label: t(`types.${type}`) }))}
          />
        )}
      />

      <View style={styles.pair}>
        <View style={styles.half}>
          <Controller
            control={control}
            name="capacity"
            render={({ field: { value, onChange } }) => (
              <Stepper
                label={t('form.capacity')}
                value={value}
                valueLabel={t('form.people', { count: value })}
                min={CAPACITY_MIN}
                max={CAPACITY_MAX}
                onChange={onChange}
              />
            )}
          />
        </View>
        <View style={styles.half}>
          <Controller
            control={control}
            name="monthlyPrice"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label={t('form.monthlyPrice')}
                prefix="₡"
                placeholder="285 000"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="number-pad"
                error={fieldError(errors.monthlyPrice?.message)}
              />
            )}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text variant="bodySmall" weight="medium" color={colors.text.secondary}>
          {t('form.location')}
        </Text>
        <Controller
          control={control}
          name="coordinate"
          render={({ field: { value, onChange } }) => (
            <LocationPickerField
              value={value}
              onChange={(coordinate) => {
                onChange(coordinate);
                if (coordinate) suggestAddress(coordinate);
              }}
            />
          )}
        />
        <Controller
          control={control}
          name="divisions"
          render={({ field: { value, onChange } }) => (
            <LocationFields
              country={DEFAULT_COUNTRY}
              value={value}
              onChange={onChange}
              error={fieldError(errors.divisions?.message)}
            />
          )}
        />
        <Controller
          control={control}
          name="addressLine"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label={t('form.addressLine')}
              placeholder={t('form.addressLinePlaceholder')}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              numberOfLines={2}
              maxLength={300}
              style={styles.multiline}
            />
          )}
        />
      </View>

      {publication ? (
        <View style={styles.section}>
          <Text variant="bodySmall" weight="medium" color={colors.text.secondary}>
            {t('form.publication')}
          </Text>
          <Controller
            control={control}
            name="published"
            render={({ field: { value, onChange } }) => (
              <SwitchRow
                label={publication.occupied ? t('status.ocupada') : value ? t('form.publishedOn') : t('form.publishedOff')}
                description={publication.occupied ? t('form.occupiedHint') : undefined}
                value={publication.occupied ? false : value}
                onChange={onChange}
                disabled={publication.occupied}
              />
            )}
          />
        </View>
      ) : null}

      {error ? (
        <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <Button label={submitLabel} loading={isSubmitting} onPress={handleSubmit(onSubmit)} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 18 },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  pair: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  section: { gap: 12 },
});
