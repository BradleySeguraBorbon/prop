import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { Button, ChipSelect, DateField, SelectField, Sheet, Text, TextField } from '@/components/ui';
import { translateError } from '@/lib/errors';
import { useFieldError } from '@/lib/forms';
import { useKeyboardHeight } from '@/lib/useKeyboardHeight';
import { useTheme } from '@/theme';

import { fetchAssignees, postTicketProgress, type TicketDetail } from '../api';
import { progressSchema, TICKET_MAX_PHOTOS, TICKET_STATUSES, TICKET_TEXT_MAX, type ProgressForm } from '../schemas';
import { TicketPhotoField } from './TicketPhotoField';

/**
 * - manage: dueño y coadministrador (estado, responsable, fecha, mensaje y fotos)
 * - maintenance: gestor de mantenimiento (lo mismo sin el responsable)
 * - reply: inquilino (mensaje y fotos)
 */
export type ProgressVariant = 'manage' | 'maintenance' | 'reply';

type TicketProgressSheetProps = {
  visible: boolean;
  variant: ProgressVariant;
  contractId: string;
  ticket: TicketDetail['ticket'];
  onClose: () => void;
  onSaved: () => void;
};

/**
 * Registrar avance o responder (mockups prop_modal_actualizar_ticket_*). Publica una
 * entrada en las actualizaciones; el estado y la fecha solo cambian así. Quien la
 * usa le cambia la key al abrirla, para empezar con los valores actuales.
 */
export function TicketProgressSheet({ visible, variant, contractId, ticket, onClose, onSaved }: TicketProgressSheetProps) {
  const { t } = useTranslation('tickets');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const fieldError = useFieldError();
  const [error, setError] = useState<string | null>(null);
  const isReply = variant === 'reply';
  const canAssign = variant === 'manage';
  const assignees = useAssignees(contractId, visible && canAssign);
  const scrollRef = useRef<ScrollView>(null);
  const [writing, setWriting] = useState(false);
  const keyboard = useKeyboardHeight();

  // El mensaje va casi al final: con el teclado abierto, la hoja se achica y hay que
  // bajar hasta él (con el botón de enviar a la vista). Se repite cuando la hoja termina
  // de achicarse o el mensaje crece, porque antes de eso el final todavía no es el real.
  function revealEnd() {
    if (writing && keyboard > 0) scrollRef.current?.scrollToEnd({ animated: true });
  }
  useEffect(() => {
    if (writing && keyboard > 0) requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  }, [writing, keyboard]);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProgressForm>({
    resolver: zodResolver(progressSchema),
    defaultValues: {
      status: ticket.status,
      assigneeId: ticket.assignee_id ?? '',
      scheduledFor: ticket.scheduled_for,
      body: '',
      photos: [],
    },
  });

  const save = handleSubmit(async (values) => {
    setError(null);
    const body = values.body || null;
    const newStatus = values.status !== ticket.status ? values.status : null;
    const scheduledFor = values.scheduledFor !== ticket.scheduled_for ? values.scheduledFor : null;
    const assigneeId = (values.assigneeId || null) !== ticket.assignee_id ? values.assigneeId || null : undefined;

    // Una actualización necesita un mensaje, un estado o una fecha; las fotos van con ella
    if (isReply && !body) return setError(t('progress.messageRequired'));
    if (!body && !newStatus && !scheduledFor) {
      if (values.photos.length > 0) return setError(t('progress.photosNeedMessage'));
      if (assigneeId === undefined) return setError(t('progress.nothingChanged'));
    }

    try {
      await postTicketProgress(ticket.id, { assigneeId, newStatus, scheduledFor, body }, values.photos);
      onSaved();
    } catch (reason) {
      setError(translateError(reason));
    }
  });

  const title = isReply ? t('progress.replyTitle', { number: ticket.number }) : t('progress.title', { number: ticket.number });

  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        onLayout={revealEnd}
        onContentSizeChange={revealEnd}
      >
        {!isReply ? (
          <Controller
            control={control}
            name="status"
            render={({ field: { onChange, value } }) => (
              <ChipSelect
                label={t('progress.status')}
                options={TICKET_STATUSES.map((status) => ({ value: status, label: tCommon(`tickets.status.${status}`) }))}
                value={value}
                onChange={onChange}
              />
            )}
          />
        ) : null}
        {canAssign ? (
          <Controller
            control={control}
            name="assigneeId"
            render={({ field: { onChange, value } }) => (
              <SelectField
                label={t('progress.assignee')}
                placeholder={t('card.noAssignee')}
                options={[
                  { value: '', label: t('card.noAssignee') },
                  ...(assignees ?? []).map((user) => ({ value: user.id, label: `${user.name} ${user.last_name}` })),
                ]}
                value={value}
                onChange={onChange}
                isLoading={assignees === undefined}
              />
            )}
          />
        ) : null}
        {!isReply ? (
          <Controller
            control={control}
            name="scheduledFor"
            render={({ field: { onChange, value } }) => (
              <DateField
                label={t('progress.scheduledFor')}
                placeholder={t('progress.datePlaceholder')}
                value={value}
                onChange={onChange}
                longFormat
              />
            )}
          />
        ) : null}
        <Controller
          control={control}
          name="body"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label={t('progress.message')}
              placeholder={isReply ? t('progress.replyPlaceholder') : t('progress.messagePlaceholder')}
              value={value}
              onChangeText={onChange}
              onFocus={() => setWriting(true)}
              onBlur={() => {
                setWriting(false);
                onBlur();
              }}
              multiline
              maxLength={TICKET_TEXT_MAX}
              error={fieldError(errors.body?.message, { max: TICKET_TEXT_MAX })}
            />
          )}
        />
        <Controller
          control={control}
          name="photos"
          render={({ field: { onChange, value } }) => (
            <TicketPhotoField value={value} onChange={onChange} max={TICKET_MAX_PHOTOS} hint={t('form.photosOptional')} />
          )}
        />
        {error ? (
          <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        <Button label={isReply ? t('progress.sendReply') : t('progress.submit')} loading={isSubmitting} onPress={save} />
      </ScrollView>
    </Sheet>
  );
}

// Posibles responsables, al abrir la hoja (undefined mientras cargan)
function useAssignees(contractId: string, enabled: boolean) {
  const [assignees, setAssignees] = useState<Awaited<ReturnType<typeof fetchAssignees>>>();

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchAssignees(contractId)
      .then((data) => active && setAssignees(data))
      .catch(() => active && setAssignees([]));
    return () => {
      active = false;
    };
  }, [contractId, enabled]);

  return assignees;
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingBottom: 4 },
});
