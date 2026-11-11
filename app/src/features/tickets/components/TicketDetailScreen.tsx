import { Image } from 'expo-image';
import { useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState, IconAlertCircle, IconCalendar, IconEdit, IconMessagePlus, IconTicket, Screen, Text, TitleHeader } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { InactivePlanNotice } from '@/features/subscriptions/components/InactivePlanNotice';
import { translateError } from '@/lib/errors';
import { useFormatters } from '@/lib/format';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

import type { TicketDetail, TicketPhoto, TicketUpdate } from '../api';
import { useTicketDetail } from '../hooks/useTicketDetail';
import { AssigneeInline, CategoryChip, PriorityPill, StatusBadge } from './TicketChips';
import { TicketFormSheet } from './TicketFormSheet';
import { TicketProgressSheet, type ProgressVariant } from './TicketProgressSheet';
import { PhotoViewer } from './PhotoViewer';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

/**
 * Detalle de un ticket (mockups prop_detalle_ticket_propietario / _inquilino):
 * resumen con responsable y fecha (una sola tarjeta, QA-29), evidencia y las actualizaciones. Abajo, "Editar datos"
 * y "Registrar avance" (o "Responder" para el inquilino).
 */
export function TicketDetailScreen({ contractId, ticketId }: { contractId: string; ticketId: string }) {
  const { t } = useTranslation('tickets');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const { data, error, isLoading, refetch } = useTicketDetail(contractId, ticketId);

  if (!data) {
    return (
      <Screen header={<TitleHeader title={t('title')} />} flush>
        {data === null ? (
          <EmptyState icon={IconTicket} title={t('detail.notFound')} />
        ) : isLoading || !error ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('detail.loadError')}
            message={translateError(error)}
            action={{ label: tCommon('actions.retry'), onPress: refetch }}
          />
        )}
      </Screen>
    );
  }

  return <TicketDetailContent data={data} contractId={contractId} onChanged={refetch} />;
}

type ContentProps = { data: TicketDetail; contractId: string; onChanged: () => void };

function TicketDetailContent({ data, contractId, onChanged }: ContentProps) {
  const { t } = useTranslation('tickets');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const { profile } = useAuth();
  const [sheet, setSheet] = useState<{ kind: 'edit' | 'progress'; key: number } | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);

  const { contract, ticket } = data;
  const isTenant = contract.tenant_id === profile?.id;
  const counterpart = isTenant ? contract.property.owner : contract.tenant;
  const subtitle = [contract.property.title, counterpart ? `${counterpart.name} ${counterpart.last_name}` : null]
    .filter(Boolean)
    .join(' · ');

  // Escribir: contrato activo con plan vigente. Editar datos: quien gestiona tickets, o el
  // inquilino que lo reportó mientras siga abierto (RLS aplica lo mismo).
  const isOpenContract = contract.status === 'activo';
  const canWrite = isOpenContract && data.isActive;
  const canEdit =
    canWrite && (data.canManage || (isTenant && ticket.reporter_id === profile?.id && ticket.status === 'abierto'));
  const canProgress = canWrite && (data.canManage || isTenant);
  const progressVariant: ProgressVariant = isTenant ? 'reply' : data.canAssign ? 'manage' : 'maintenance';

  const reporter = ticket.reporter_id === profile?.id
    ? t('detail.reportedByMe')
    : ticket.reporter
      ? `${ticket.reporter.name} ${ticket.reporter.last_name}`
      : null;
  const created = new Date(ticket.created_at);
  const reportedAt = `${format.shortDate(created)}, ${format.time(created)}`;

  function close() {
    setSheet(null);
  }

  function saved() {
    setSheet(null);
    onChanged();
  }

  return (
    <Screen header={<TitleHeader title={t('detail.title', { number: ticket.number })} subtitle={subtitle} />} flush>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.row}>
            <PriorityPill priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </View>
          <Text variant="bodyLarge" weight="semibold">
            {ticket.title}
          </Text>
          {ticket.description ? (
            <Text variant="bodySmall" color={colors.text.secondary}>
              {ticket.description}
            </Text>
          ) : null}
          <View style={styles.row}>
            <CategoryChip category={ticket.category} />
            <Text variant="micro" color={colors.text.muted} numberOfLines={1} style={styles.shrink}>
              {reporter ? `${reporter} · ${reportedAt}` : reportedAt}
            </Text>
          </View>

          {/* Responsable y fecha en la misma tarjeta, tras un separador ligero, como en la lista */}
          <View style={[styles.grid, styles.divided]}>
            <View style={[styles.cell, styles.assigneeCell]}>
              <Text variant="caption" color={colors.text.secondary}>
                {t('detail.assignee')}
              </Text>
              <AssigneeInline assignee={ticket.assignee} assigneeId={ticket.assignee_id} isTenant={isTenant} size="regular" />
            </View>
            <View style={styles.cell}>
              <Text variant="caption" color={colors.text.secondary}>
                {ticket.status === 'resuelto' ? t('detail.resolvedAt') : t('detail.scheduledFor')}
              </Text>
              <Text variant="body" weight="medium" color={ticket.scheduled_for || ticket.resolved_at ? undefined : colors.text.muted}>
                {ticket.status === 'resuelto' && ticket.resolved_at
                  ? format.mediumDate(new Date(ticket.resolved_at))
                  : ticket.scheduled_for
                    ? format.mediumDate(ticket.scheduled_for)
                    : t('detail.noDate')}
              </Text>
            </View>
          </View>
        </View>

        {isOpenContract && !data.isActive ? <InactivePlanNotice /> : null}

        <View style={styles.section}>
          <View style={styles.row}>
            <Text variant="sectionTitle" weight="semibold">
              {t('detail.evidence')}
            </Text>
            <Text variant="micro" color={colors.text.muted}>
              {t('card.photos', { count: ticket.photos.length })}
            </Text>
          </View>
          {ticket.photos.length > 0 ? (
            <PhotoRow photos={ticket.photos} size="large" onOpen={setViewing} />
          ) : (
            <Text variant="bodySmall" color={colors.text.muted}>
              {t('detail.noPhotos')}
            </Text>
          )}
        </View>

        <View style={styles.section}>
          <Text variant="sectionTitle" weight="semibold">
            {t('detail.updates')}
          </Text>
          {ticket.updates.length > 0 ? (
            <View>
              <View style={styles.line} />
              {ticket.updates.map((update) => (
                <UpdateEntry
                  key={update.id}
                  update={update}
                  isMine={update.author_id === profile?.id}
                  fromTenant={update.author_id === contract.tenant_id}
                  onOpenPhoto={setViewing}
                />
              ))}
            </View>
          ) : (
            <Text variant="bodySmall" color={colors.text.muted}>
              {t('detail.noUpdates')}
            </Text>
          )}
        </View>
      </ScrollView>

      {canEdit || canProgress ? (
        <View style={styles.actions}>
          {canEdit ? (
            <ActionButton icon={IconEdit} label={t('detail.editData')} onPress={() => setSheet({ kind: 'edit', key: Date.now() })} />
          ) : null}
          {canProgress ? (
            <ActionButton
              icon={IconMessagePlus}
              label={isTenant ? t('detail.reply') : t('detail.addProgress')}
              primary
              onPress={() => setSheet({ kind: 'progress', key: Date.now() })}
            />
          ) : null}
        </View>
      ) : null}

      {sheet?.kind === 'edit' ? (
        <TicketFormSheet
          key={sheet.key}
          visible
          contractId={contractId}
          ticket={ticket}
          canSetPriority={data.canManage}
          onClose={close}
          onSaved={saved}
        />
      ) : null}
      {sheet?.kind === 'progress' ? (
        <TicketProgressSheet
          key={sheet.key}
          visible
          variant={progressVariant}
          contractId={contractId}
          ticket={ticket}
          onClose={close}
          onSaved={saved}
        />
      ) : null}
      <PhotoViewer url={viewing} onClose={() => setViewing(null)} />
    </Screen>
  );
}

type UpdateEntryProps = {
  update: TicketUpdate;
  isMine: boolean;
  /** Nodo azul para el inquilino y ámbar para quien gestiona, como en el mockup */
  fromTenant: boolean;
  onOpenPhoto: (url: string) => void;
};

// Una actualización en la línea de tiempo: autor, fecha, mensaje, estado o fecha nuevos y fotos
function UpdateEntry({ update, isMine, fromTenant, onOpenPhoto }: UpdateEntryProps) {
  const { t } = useTranslation('tickets');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const created = new Date(update.created_at);
  const author = isMine ? t('detail.me') : update.author ? `${update.author.name} ${update.author.last_name}` : '';

  return (
    <View style={styles.entry}>
      <View style={[styles.node, { backgroundColor: fromTenant ? colors.semantic.info.soft : colors.semantic.warning.soft }]} />
      <View style={[styles.card, styles.entryCard]}>
        <View style={styles.row}>
          <Text variant="caption" weight="semibold" numberOfLines={1} style={styles.shrink}>
            {author}
          </Text>
          <Text variant="micro" color={colors.text.muted}>
            {`${format.shortDate(created)}, ${format.time(created)}`}
          </Text>
        </View>
        {update.body ? (
          <Text variant="caption" color={colors.text.secondary}>
            {update.body}
          </Text>
        ) : null}
        {update.new_status || update.scheduled_for ? (
          <View style={styles.tags}>
            {update.new_status ? <StatusBadge status={update.new_status} /> : null}
            {update.scheduled_for ? (
              <View style={styles.dateTag}>
                <IconCalendar size={12} color={colors.text.secondary} />
                <Text variant="micro" color={colors.text.secondary}>
                  {format.shortDate(update.scheduled_for)}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
        {update.photos.length > 0 ? <PhotoRow photos={update.photos} size="small" onOpen={onOpenPhoto} /> : null}
      </View>
    </View>
  );
}

function PhotoRow({ photos, size, onOpen }: { photos: TicketPhoto[]; size: 'large' | 'small'; onOpen: (url: string) => void }) {
  const { t } = useTranslation('tickets');
  const styles = useStyles(createStyles);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
      {photos.map((photo, index) => (
        <Pressable
          key={photo.id}
          accessibilityRole="imagebutton"
          accessibilityLabel={t('detail.openPhoto', { number: index + 1 })}
          disabled={!photo.url}
          onPress={() => photo.url && onOpen(photo.url)}
          style={[styles.photo, size === 'large' ? styles.photoLarge : styles.photoSmall]}
        >
          {photo.url ? <Image source={photo.url} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
        </Pressable>
      ))}
    </ScrollView>
  );
}

type ActionButtonProps = { icon: IconComponent; label: string; primary?: boolean; onPress: () => void };

function ActionButton({ icon: Icon, label, primary = false, onPress }: ActionButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const color = primary ? colors.text.onBrand : colors.text.onTint;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.action, primary ? styles.actionPrimary : styles.actionSecondary, pressed && styles.pressed]}
    >
      <Icon size={16} color={color} />
      <Text variant="body" weight="medium" color={color}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

const NODE = 9;
const NODE_LEFT = 5;

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    content: { gap: 14, paddingHorizontal: spacing.screenX * 1.5, paddingTop: 6, paddingBottom: spacing.sectionY * 1.5 },
    card: {
      gap: 8,
      padding: 14,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    shrink: { flexShrink: 1 },
    grid: { flexDirection: 'row', gap: 16 },
    // El nombre del responsable necesita más ancho que la fecha
    assigneeCell: { flex: 1.5 },
    // Separador ligero entre el reporte y su atención (el mismo del pie de la tarjeta de la lista)
    divided: {
      marginTop: 4,
      paddingTop: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border.default,
    },
    cell: { flex: 1, gap: 6 },
    section: { gap: 10 },
    photos: { gap: 8 },
    photo: { borderRadius: radii.thumbnail, overflow: 'hidden', backgroundColor: colors.imagePlaceholder.cyan100 },
    photoLarge: { width: 84, height: 68 },
    photoSmall: { width: 68, height: 56 },
    // Línea vertical de la línea de tiempo, detrás de los nodos
    line: {
      position: 'absolute',
      left: NODE_LEFT + NODE / 2,
      top: 8,
      bottom: 16,
      width: StyleSheet.hairlineWidth * 2,
      backgroundColor: colors.border.default,
    },
    entry: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    node: { width: NODE, height: NODE, borderRadius: radii.circle, marginTop: 14, marginLeft: NODE_LEFT },
    entryCard: { flex: 1, gap: 6, paddingVertical: 10, paddingHorizontal: 12 },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    dateTag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 3,
      paddingHorizontal: 9,
      borderRadius: radii.pill,
      backgroundColor: colors.surface.neutralChip,
    },
    actions: {
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: spacing.screenX * 1.5,
      paddingTop: 12,
      paddingBottom: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border.default,
      backgroundColor: colors.surface.app,
    },
    action: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 13,
      borderRadius: radii.control,
    },
    actionPrimary: { backgroundColor: colors.brand[500] },
    actionSecondary: { borderWidth: 1, borderColor: colors.border.default, backgroundColor: colors.surface.card },
    pressed: { opacity: 0.85 },
  });
