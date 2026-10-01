import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, DateField, Stepper, Text, TextField } from '@/components/ui';
import { parseAmount } from '@/features/properties/schemas';
import { UserEmailSearch } from '@/features/users/components/UserEmailSearch';
import { useUserEmailSearch } from '@/features/users/hooks/useUserEmailSearch';
import { today, toISODate } from '@/lib/dates';
import { useFieldError } from '@/lib/forms';
import { useTheme } from '@/theme';

import { useCreateContractRequest } from '../hooks/useCreateContractRequest';
import { contractRequestSchema, PAYMENT_DAY_MAX, PAYMENT_DAY_MIN, type ContractRequestForm as FormValues } from '../schemas';

type ContractRequestFormProps = {
  propertyId: string;
  /** Precio publicado de la propiedad: prellena el monto */
  monthlyPrice: number;
  onSent: () => void;
};

/**
 * Nueva solicitud de contrato: primero se busca al inquilino por correo
 * (find_user_by_email) y luego se llenan los términos. El contrato lo crea
 * la base cuando el inquilino acepta.
 */
export function ContractRequestForm({ propertyId, monthlyPrice, onSent }: ContractRequestFormProps) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const fieldError = useFieldError();
  const search = useUserEmailSearch('inquilino', {
    notFound: t('request.new.notFound'),
  });
  const { submit, error } = useCreateContractRequest(onSent);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(contractRequestSchema),
    defaultValues: {
      monthlyAmount: String(monthlyPrice),
      paymentDay: PAYMENT_DAY_MIN,
      startDate: toISODate(today()),
      endDate: null,
    },
  });
  const tenant = search.found;
  const startDate = useWatch({ control, name: 'startDate' });

  const send = handleSubmit((values) =>
    tenant
      ? submit({
          propertyId,
          tenantId: tenant.id,
          startDate: values.startDate,
          endDate: values.endDate,
          monthlyAmount: parseAmount(values.monthlyAmount),
          paymentDay: values.paymentDay,
        })
      : undefined,
  );

  return (
    <View style={styles.form}>
      <Text variant="body" color={colors.text.secondary}>
        {t('request.new.hint')}
      </Text>
      <UserEmailSearch search={search} label={t('request.new.email')} placeholder={t('request.new.emailPlaceholder')} />

      {!tenant ? (
        <Button label={t('request.new.search')} loading={search.isSearching} onPress={search.search} />
      ) : (
        <>
          <Text variant="body" weight="medium" color={colors.text.link} onPress={search.reset} style={styles.link}>
            {t('request.new.changeTenant')}
          </Text>

          <Text variant="sectionTitle" weight="semibold">
            {t('request.new.terms')}
          </Text>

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
              <Stepper
                label={t('request.fields.paymentDay')}
                value={value}
                valueLabel={t('request.fields.paymentDayValue', { day: value })}
                min={PAYMENT_DAY_MIN}
                max={PAYMENT_DAY_MAX}
                onChange={onChange}
              />
            )}
          />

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

          {error ? (
            <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Button label={t('request.new.submit')} loading={isSubmitting} onPress={send} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
  link: { alignSelf: 'flex-start' },
  // Inicio y fin lado a lado, como en el mockup de editar contrato
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
});
