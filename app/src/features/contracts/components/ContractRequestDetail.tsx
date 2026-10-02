import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Badge, Button, IconChevronRight, Text, type BadgeTone } from '@/components/ui';
import { coverPhotoUrl } from '@/features/properties/api';
import { PropertyThumb } from '@/features/properties/components/PropertyThumb';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';
import type { Enums } from '@/types/database';

import { useActiveContract } from '../ActiveContractProvider';
import type { ContractRequestDetail as Detail } from '../api';
import { useCancelContractRequest } from '../hooks/useCancelContractRequest';
import { useRespondContractRequest } from '../hooks/useRespondContractRequest';
import { ContractTerms } from './ContractTerms';
import { LegalNotice } from './LegalNotice';

const STATUS_TONE: Record<Enums<'contract_request_status'>, BadgeTone> = {
  pendiente: 'warning',
  aceptada: 'success',
  rechazada: 'neutral',
  cancelada: 'neutral',
};

// Al rechazar o cancelar se vuelve a la pantalla anterior (inicio o detalle de la propiedad)
function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Detalle de una solicitud de contrato: la propiedad, quién la envió, los
 * términos y las acciones según quién mira. El inquilino acepta o rechaza;
 * quien gestiona contratos en la propiedad la cancela.
 */
export function ContractRequestDetail({ detail }: { detail: Detail }) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const { refresh } = useActiveContract();
  const { request, isTenant, canRespond, canCancel, isActive } = detail;
  const { property, requester, tenant } = request;
  const place = [property.location?.locality, property.location?.admin_area_2].filter(Boolean).join(', ');

  // Al aceptar, el inicio y las pestañas pasan a la variante con contrato
  const respond = useRespondContractRequest((accepted) => {
    if (accepted) {
      refresh();
      router.replace('/');
    } else {
      leave();
    }
  });
  const cancel = useCancelContractRequest(leave);
  const error = respond.error ?? cancel.error;

  function confirmReject() {
    Alert.alert(t('request.received.rejectConfirm.title'), t('request.received.rejectConfirm.message'), [
      { text: t('request.received.rejectConfirm.keep'), style: 'cancel' },
      { text: t('request.received.rejectConfirm.confirm'), style: 'destructive', onPress: () => respond.respond(request.id, false) },
    ]);
  }

  function confirmCancel() {
    Alert.alert(t('request.sent.cancelConfirm.title'), t('request.sent.cancelConfirm.message'), [
      { text: t('request.sent.cancelConfirm.keep'), style: 'cancel' },
      { text: t('request.sent.cancelConfirm.confirm'), style: 'destructive', onPress: () => cancel.cancel(request.id) },
    ]);
  }

  return (
    <View style={styles.content}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/properties/[id]', params: { id: property.id } })}
        style={({ pressed }) => [styles.card, styles.row, pressed && styles.pressed]}
      >
        <PropertyThumb url={coverPhotoUrl(property.photos)} size={56} />
        <View style={styles.flex}>
          <Text variant="bodyLarge" weight="semibold" numberOfLines={2}>
            {property.title}
          </Text>
          {place ? (
            <Text variant="bodySmall" color={colors.text.secondary} numberOfLines={1}>
              {place}
            </Text>
          ) : null}
        </View>
        <IconChevronRight size={20} color={colors.text.mutedIcon} />
      </Pressable>

      <View style={styles.section}>
        <View style={styles.row}>
          <Badge label={t(`request.status.${request.status}`)} tone={STATUS_TONE[request.status]} dot={false} />
          {request.contract_id && request.status === 'pendiente' ? (
            <Badge label={t('request.reactivation')} tone="info" dot={false} />
          ) : null}
        </View>
        {requester ? (
          <Text variant="body" color={colors.text.secondary}>
            {t('request.detail.sentBy', {
              name: `${requester.name} ${requester.last_name}`,
              date: format.mediumDate(new Date(request.created_at)),
            })}
          </Text>
        ) : null}
        {!isTenant && tenant ? (
          <Text variant="body" color={colors.text.secondary}>
            {t('request.detail.sentTo', { name: `${tenant.name} ${tenant.last_name}` })}
          </Text>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text variant="sectionTitle" weight="semibold">
          {t('request.detail.terms')}
        </Text>
        <ContractTerms terms={request} />
      </View>

      {error ? (
        <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      {canRespond && isActive ? (
        <View style={styles.buttons}>
          <Button
            label={t('request.received.reject')}
            variant="secondary"
            disabled={respond.pendingId !== null}
            onPress={confirmReject}
            style={styles.flex}
          />
          <Button
            label={t('request.received.accept')}
            loading={respond.pendingId !== null}
            onPress={() => respond.respond(request.id, true)}
            style={styles.flex}
          />
        </View>
      ) : null}
      {canRespond && isActive ? <LegalNotice /> : null}
      {canRespond && !isActive ? (
        <Text variant="bodySmall" color={colors.text.secondary}>
          {t('request.received.inactive')}
        </Text>
      ) : null}
      {canCancel ? (
        <Button label={t('request.sent.cancel')} variant="secondary" loading={cancel.isCancelling} onPress={confirmCancel} />
      ) : null}
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    content: { gap: 20, paddingBottom: 24 },
    section: { gap: 10 },
    card: {
      padding: 12,
      borderRadius: radii.card,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    flex: { flex: 1 },
    buttons: { flexDirection: 'row', gap: 10 },
    pressed: { opacity: 0.8 },
  });
