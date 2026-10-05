import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { Button, ChipSelect, Sheet, Text, TextField } from '@/components/ui';
import { translateError } from '@/lib/errors';
import { useFieldError } from '@/lib/forms';
import { useTheme } from '@/theme';

import { createTicket, updateTicket, type TicketDetail } from '../api';
import {
  TICKET_CATEGORIES,
  TICKET_MAX_PHOTOS,
  TICKET_PRIORITIES,
  TICKET_TEXT_MAX,
  TICKET_TITLE_MAX,
  ticketSchema,
  type TicketForm,
} from '../schemas';
import { CATEGORY_ICON } from './TicketChips';
import { TicketPhotoField } from './TicketPhotoField';

type TicketFormSheetProps = {
  visible: boolean;
  contractId: string;
  /** Sin ticket, crea uno nuevo */
  ticket?: TicketDetail['ticket'];
  /** El inquilino elige la prioridad al crear, pero no la cambia al editar */
  canSetPriority: boolean;
  onClose: () => void;
  /** Recibe el id del ticket guardado */
  onSaved: (ticketId: string) => void;
};

/**
 * Crear o editar los datos de un ticket (mockup prop_modal_editar_ticket): título,
 * categoría, prioridad, descripción y fotos. El estado no está aquí: se cambia al
 * registrar un avance. Quien la usa le cambia la key al abrirla, para empezar con
 * los datos actuales.
 */
export function TicketFormSheet({ visible, contractId, ticket, canSetPriority, onClose, onSaved }: TicketFormSheetProps) {
  const { t } = useTranslation('tickets');
  const { colors } = useTheme();
  const fieldError = useFieldError();
  const [error, setError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TicketForm>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      title: ticket?.title ?? '',
      category: ticket?.category ?? 'mantenimiento',
      priority: ticket?.priority ?? 'media',
      description: ticket?.description ?? '',
      photos: [],
    },
  });

  const save = handleSubmit(async (values) => {
    setError(null);
    const fields = {
      title: values.title,
      category: values.category,
      description: values.description || null,
      ...(canSetPriority ? { priority: values.priority } : {}),
    };
    try {
      if (ticket) {
        await updateTicket(ticket.id, fields, values.photos, ticket.photos.length);
        onSaved(ticket.id);
      } else {
        onSaved(await createTicket(contractId, fields, values.photos));
      }
    } catch (reason) {
      setError(translateError(reason));
    }
  });

  return (
    <Sheet
      visible={visible}
      title={ticket ? t('form.editTitle', { number: ticket.number }) : t('form.newTitle')}
      onClose={onClose}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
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
              maxLength={TICKET_TITLE_MAX}
              error={fieldError(errors.title?.message, { max: TICKET_TITLE_MAX })}
            />
          )}
        />
        <Controller
          control={control}
          name="category"
          render={({ field: { onChange, value } }) => (
            <ChipSelect
              label={t('form.category')}
              options={TICKET_CATEGORIES.map((category) => ({
                value: category,
                label: t(`category.${category}`),
                icon: CATEGORY_ICON[category],
              }))}
              value={value}
              onChange={onChange}
            />
          )}
        />
        {canSetPriority ? (
          <Controller
            control={control}
            name="priority"
            render={({ field: { onChange, value } }) => (
              <ChipSelect
                label={t('form.priority')}
                options={TICKET_PRIORITIES.map((priority) => ({ value: priority, label: t(`priority.${priority}`) }))}
                value={value}
                onChange={onChange}
              />
            )}
          />
        ) : null}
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
              maxLength={TICKET_TEXT_MAX}
              error={fieldError(errors.description?.message, { max: TICKET_TEXT_MAX })}
            />
          )}
        />
        <Controller
          control={control}
          name="photos"
          render={({ field: { onChange, value } }) => (
            <TicketPhotoField
              value={value}
              onChange={onChange}
              max={TICKET_MAX_PHOTOS}
              saved={ticket?.photos}
              hint={t('form.photosUpTo', { max: TICKET_MAX_PHOTOS })}
            />
          )}
        />
        {error ? (
          <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        <Button label={ticket ? t('form.save') : t('form.create')} loading={isSubmitting} onPress={save} />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingBottom: 4 },
});
