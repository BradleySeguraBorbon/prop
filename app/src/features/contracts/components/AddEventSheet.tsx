import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { Button, DateField, Sheet, Text, TextField } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { today, toISODate } from '@/lib/dates';
import { translateError } from '@/lib/errors';
import { useFieldError } from '@/lib/forms';
import { useTheme } from '@/theme';

import { addContractEvent } from '../api';
import { contractEventSchema, type ContractEventForm } from '../schemas';

type AddEventSheetProps = {
  visible: boolean;
  contractId: string;
  onClose: () => void;
  onAdded: () => void;
};

/**
 * Agregar evento (mockup prop_modal_agregar_evento), sin el selector de tipo:
 * pagos y tickets se registran en sus pantallas. La fecha ubica el evento en el calendario.
 */
export function AddEventSheet({ visible, contractId, onClose, onAdded }: AddEventSheetProps) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const { profile } = useAuth();
  const fieldError = useFieldError();
  const [error, setError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContractEventForm>({
    resolver: zodResolver(contractEventSchema),
    defaultValues: { title: '', occurredOn: toISODate(today()), description: '' },
  });

  const save = handleSubmit(async (values) => {
    if (!profile) return;
    setError(null);
    try {
      await addContractEvent(contractId, profile.id, {
        title: values.title,
        occurredOn: values.occurredOn,
        description: values.description || null,
      });
      onAdded();
    } catch (reason) {
      setError(translateError(reason));
    }
  });

  return (
    <Sheet visible={visible} title={t('event.title')} onClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Controller
          control={control}
          name="title"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label={t('event.name')}
              placeholder={t('event.namePlaceholder')}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={fieldError(errors.title?.message)}
            />
          )}
        />
        <Controller
          control={control}
          name="occurredOn"
          render={({ field: { value, onChange } }) => (
            <DateField
              label={t('event.date')}
              placeholder={t('request.fields.datePlaceholder')}
              value={value || null}
              onChange={onChange}
              error={fieldError(errors.occurredOn?.message)}
              longFormat
            />
          )}
        />
        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label={t('event.description')}
              placeholder={t('event.descriptionPlaceholder')}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
            />
          )}
        />
        {error ? (
          <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        <Button label={t('event.submit')} loading={isSubmitting} onPress={save} />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingBottom: 4 },
});
