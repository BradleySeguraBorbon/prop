import { useMemo } from 'react';
import { Controller, useWatch, type Control, type FieldErrors } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { DateField, SelectField, TextField } from '@/components/ui';
import { useFieldError } from '@/lib/forms';

import { PAYMENT_DAY_MAX, PAYMENT_DAY_MIN, type ContractTermsForm } from '../schemas';

type ContractTermsFieldsProps = {
  control: Control<ContractTermsForm>;
  errors: FieldErrors<ContractTermsForm>;
};

/**
 * Campos de los términos, en el orden del mockup prop_modal_editar_detalles_contrato:
 * inicio y fin lado a lado, monto mensual y día de pago (selector "Día N de cada mes").
 * Se usan al editar un contrato y al solicitar o reactivar uno.
 */
export function ContractTermsFields({ control, errors }: ContractTermsFieldsProps) {
  const { t } = useTranslation('contracts');
  const fieldError = useFieldError();
  const startDate = useWatch({ control, name: 'startDate' });

  const paymentDays = useMemo(
    () =>
      Array.from({ length: PAYMENT_DAY_MAX - PAYMENT_DAY_MIN + 1 }, (_, index) => {
        const day = PAYMENT_DAY_MIN + index;
        return { value: String(day), label: t('request.fields.paymentDayOption', { day }) };
      }),
    [t],
  );

  return (
    <>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Controller
            control={control}
            name="startDate"
            render={({ field: { value, onChange } }) => (
              <DateField
                label={t('request.fields.startDate')}
                placeholder={t('request.fields.datePlaceholder')}
                value={value || null}
                onChange={onChange}
                error={fieldError(errors.startDate?.message)}
              />
            )}
          />
        </View>
        <View style={styles.flex}>
          <Controller
            control={control}
            name="endDate"
            render={({ field: { value, onChange } }) => (
              <DateField
                label={t('request.fields.endDate')}
                placeholder={t('request.fields.datePlaceholder')}
                value={value}
                onChange={onChange}
                onClear={() => onChange(null)}
                minimumDate={startDate || undefined}
                error={fieldError(errors.endDate?.message)}
              />
            )}
          />
        </View>
      </View>

      <Controller
        control={control}
        name="monthlyAmount"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('request.fields.monthlyAmount')}
            prefix="₡"
            placeholder="285 000"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            keyboardType="number-pad"
            error={fieldError(errors.monthlyAmount?.message)}
          />
        )}
      />

      <Controller
        control={control}
        name="paymentDay"
        render={({ field: { value, onChange } }) => (
          <SelectField
            label={t('request.fields.paymentDay')}
            placeholder={t('request.fields.paymentDay')}
            options={paymentDays}
            value={String(value)}
            onChange={(day) => onChange(Number(day))}
          />
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
});
