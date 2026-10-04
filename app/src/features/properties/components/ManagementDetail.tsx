import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Badge, Button, IconChevronRight, IconClock, IconMapPin, IconTicket, LocationPreview, Text } from '@/components/ui';
import { SentRequestCard } from '@/features/contracts/components/SentRequestCard';
import { useFormatters } from '@/lib/format';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

import type { PropertyDetail } from '../api';
import { useBadgeLabel } from '../hooks/useBadgeLabel';
import { usePublication } from '../hooks/usePublication';
import { fullName } from '../summary';
import { PhotoCarousel } from './PhotoCarousel';

type ManagementDetailProps = {
  property: PropertyDetail;
  photos: string[];
  contract: PropertyDetail['contracts'][number] | null;
  /** Solicitud de contrato pendiente; solo la ve quien tiene `contrato` */
  pendingRequest: PropertyDetail['requests'][number] | null;
  nextPayment: Date | null;
  openTickets: number;
  managers: { active: PropertyDetail['managers']; pending: PropertyDetail['managers'] };
  /** Permiso `propiedad` (hoy, el dueño): editar, publicar y administrar gestores; si no, solo consulta */
  canManage: boolean;
  /** Permiso `contrato`: enviar solicitudes de contrato (cancelarlas va en su detalle) */
  canContract: boolean;
  onChanged: () => void;
};

// Detalle de gestión (mockup prop_detalle_propiedad_propietario), para el dueño y sus gestores
export function ManagementDetail({
  property,
  photos,
  contract,
  pendingRequest,
  nextPayment,
  openTickets,
  managers,
  canManage,
  canContract,
  onChanged,
}: ManagementDetailProps) {
  const { t } = useTranslation('properties');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const badgeLabel = useBadgeLabel();
  const { setPublished, isSaving, error } = usePublication(onChanged);
  const [expanded, setExpanded] = useState(false);

  const status = badgeLabel({ kind: 'status', status: property.status });
  const place = [property.location?.admin_area_2, property.location?.admin_area_1].filter(Boolean).join(', ');
  const isPublished = property.status === 'publicada';
  const managerCount = managers.active.length + managers.pending.length;
  const { location } = property;
  const coordinate =
    location?.latitude != null && location.longitude != null
      ? { latitude: location.latitude, longitude: location.longitude }
      : null;

  return (
    <View>
      <PhotoCarousel
        photos={photos}
        overlay={
          <>
            <Badge label={t(`status.${property.status}`)} tone={status.tone} dot={false} />
            {property.is_featured ? <Badge label={t('detail.featured')} tone="info" dot={false} /> : null}
          </>
        }
      />

      <View style={styles.section}>
        <View style={styles.titleBlock}>
          <Text variant="h1">{property.title}</Text>
          {place ? (
            <View style={styles.inline}>
              <IconMapPin size={16} color={colors.text.secondary} />
              <Text variant="body" color={colors.text.secondary}>
                {place}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.inline}>
          <Badge label={t(`types.${property.type}`)} tone="info" dot={false} />
          <Badge label={t('form.people', { count: property.capacity })} tone="info" dot={false} />
        </View>

        {property.description ? (
          <View>
            <Text variant="body" color={colors.text.secondary} numberOfLines={expanded ? undefined : 4}>
              {property.description}
            </Text>
            <Text variant="body" weight="medium" color={colors.text.link} onPress={() => setExpanded((value) => !value)}>
              {expanded ? t('detail.showLess') : t('detail.showMore')}
            </Text>
          </View>
        ) : null}

        <Text variant="h1">
          {format.currency(property.monthly_price)}
          <Text variant="body" color={colors.text.secondary}>
            {' '}
            {t('detail.perMonth')}
          </Text>
        </Text>

        {canManage ? (
          <View style={styles.buttons}>
            <Button
              label={t('detail.edit')}
              variant="secondary"
              onPress={() => router.push({ pathname: '/properties/[id]/edit', params: { id: property.id } })}
              style={styles.flex}
            />
            {property.status !== 'ocupada' ? (
              <Button
                label={isPublished ? t('detail.unpublish') : t('detail.publish')}
                loading={isSaving}
                onPress={() => setPublished(property.id, !isPublished, !property.published_at)}
                style={styles.flex}
              />
            ) : null}
          </View>
        ) : null}
        {error ? (
          <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </View>

      {coordinate ? (
        <View style={styles.section}>
          <Text variant="sectionTitle" weight="semibold">
            {t('detail.location')}
          </Text>
          <LocationPreview coordinate={coordinate} />
        </View>
      ) : null}

      <View style={styles.divider} />

      <View style={styles.section}>
        <Text variant="sectionTitle" weight="semibold">
          {t('detail.contract.title')}
        </Text>
        {contract ? (
          <View style={styles.card}>
            <View style={styles.row}>
              {contract.tenant ? <Avatar name={contract.tenant.name} lastName={contract.tenant.last_name} tone="tint" size={42} /> : null}
              <View style={styles.flex}>
                <Text variant="bodyLarge" weight="medium">
                  {fullName(contract.tenant)}
                </Text>
                <Text variant="bodySmall" color={colors.text.secondary}>
                  {t('detail.contract.tenantSince', { date: format.shortMonthYear(contract.start_date) })}
                </Text>
              </View>
              <Badge label={t('detail.contract.active')} tone="success" dot={false} />
            </View>
            <View style={styles.row}>
              <View style={styles.infoBox}>
                <Text variant="caption" color={colors.text.secondary}>
                  {t('detail.contract.nextPayment')}
                </Text>
                <Text variant="body" weight="medium">
                  {nextPayment ? format.mediumDate(nextPayment) : t('detail.contract.none')}
                </Text>
              </View>
              <View style={styles.infoBox}>
                <Text variant="caption" color={colors.text.secondary}>
                  {t('detail.contract.endsOn')}
                </Text>
                <Text variant="body" weight="medium">
                  {contract.end_date ? format.shortMonthYear(contract.end_date) : t('detail.contract.noEnd')}
                </Text>
              </View>
            </View>
            <Button
              label={t('detail.contract.manage')}
              variant="secondary"
              onPress={() => router.push({ pathname: '/contracts/[id]', params: { id: contract.id } })}
            />
          </View>
        ) : pendingRequest ? (
          <SentRequestCard request={pendingRequest} />
        ) : (
          <View style={styles.card}>
            <Text variant="body" color={colors.text.secondary}>
              {t('detail.contract.empty')}
            </Text>
            {/* El contrato se crea cuando el inquilino acepta la solicitud */}
            {canContract ? (
              <Button
                label={t('detail.contract.create')}
                variant="secondary"
                onPress={() => router.push({ pathname: '/properties/[id]/contract-new', params: { id: property.id } })}
              />
            ) : null}
          </View>
        )}
      </View>

      {canManage ? (
        <View style={styles.section}>
          <Text variant="sectionTitle" weight="semibold">
            {t('detail.managers.title')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/properties/[id]/managers', params: { id: property.id } })}
            style={({ pressed }) => [styles.card, styles.row, pressed && styles.pressed]}
          >
            {managerCount > 0 ? (
              <View style={styles.avatars}>
                {[...managers.active, ...managers.pending].slice(0, 3).map((manager, index) =>
                  manager.manager ? (
                    <View key={index} style={[styles.avatarRing, index > 0 && styles.overlap]}>
                      <Avatar
                        name={manager.manager.name}
                        lastName={manager.manager.last_name}
                        size={34}
                        tone={manager.status === 'activo' ? 'tint' : 'muted'}
                      />
                    </View>
                  ) : null,
                )}
              </View>
            ) : null}
            <View style={styles.flex}>
              <Text variant="body" weight="medium">
                {managerCount > 0
                  ? t('detail.managers.summary', { active: managers.active.length, pending: managers.pending.length })
                  : t('detail.managers.empty')}
              </Text>
              <Text variant="bodySmall" color={colors.text.secondary}>
                {managerCount > 0 ? t('detail.managers.hint') : t('detail.managers.emptyHint')}
              </Text>
            </View>
            <IconChevronRight size={20} color={colors.text.mutedIcon} />
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.section, styles.bottom]}>
        {/* Los tickets son del contrato: sin uno activo, solo se ve el conteo */}
        <Pressable
          accessibilityRole={contract ? 'button' : undefined}
          disabled={!contract}
          onPress={() => contract && router.push({ pathname: '/contracts/[id]/tickets', params: { id: contract.id } })}
          style={({ pressed }) => [styles.tile, { backgroundColor: colors.semantic.warning.bg }, pressed && styles.pressed]}
        >
          <IconTicket size={20} color={colors.semantic.warning.text} />
          <Text variant="body" color={colors.semantic.warning.text}>
            {t('detail.openTickets', { count: openTickets })}
          </Text>
        </Pressable>
        {contract ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/contracts/[id]/logbook', params: { id: contract.id } })}
            style={({ pressed }) => [styles.card, styles.row, styles.center, pressed && styles.pressed]}
          >
            <IconClock size={18} color={colors.text.muted} />
            <Text variant="body" weight="medium" color={colors.text.secondary}>
              {t('detail.logbook')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    section: { paddingHorizontal: spacing.screenX * 1.5, paddingTop: 18, gap: 12 },
    bottom: { paddingBottom: 32 },
    titleBlock: { gap: 4 },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
    buttons: { flexDirection: 'row', gap: 10 },
    flex: { flex: 1 },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border.default,
      marginHorizontal: spacing.screenX * 1.5,
      marginTop: 18,
    },
    card: {
      gap: 12,
      padding: 14,
      borderRadius: radii.card,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    center: { justifyContent: 'center' },
    infoBox: { flex: 1, gap: 2, padding: 10, borderRadius: radii.thumbnail, backgroundColor: colors.brand[50] },
    avatars: { flexDirection: 'row' },
    avatarRing: { borderRadius: radii.circle, borderWidth: 2, borderColor: colors.surface.card },
    overlap: { marginLeft: -12 },
    tile: { gap: 6, padding: 12, borderRadius: radii.control },
    pressed: { opacity: 0.8 },
  });
