import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Badge, IconChevronRight, Text } from '@/components/ui';
import { coverPhotoUrl } from '@/features/properties/api';
import { PropertyThumb } from '@/features/properties/components/PropertyThumb';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { HistoryContract } from '../api';

type HistoryCardProps = {
  contract: HistoryContract;
  /** El inquilino ve la propiedad y su dueño; dueño y gestor, al inquilino */
  isTenant: boolean;
  /** Dueño y gestor sin propiedad fija: la tarjeta dice de cuál fue el contrato */
  showProperty: boolean;
  /** Quien mira todavía puede reseñar este contrato */
  pendingReview: boolean;
  onPress: () => void;
};

/**
 * Un contrato finalizado (mockups prop_historial_contratos_*): sin badge de estado,
 * porque todos lo comparten; el chevron indica que abre el contrato.
 */
export function HistoryCard({ contract, isTenant, showProperty, pendingReview, onPress }: HistoryCardProps) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();

  const { property, tenant } = contract;
  const owner = property?.owner;
  const dates = contract.end_date
    ? `${format.mediumDate(contract.start_date)} – ${format.mediumDate(contract.end_date)}`
    : t('history.since', { date: format.mediumDate(contract.start_date) });
  const price = t('history.perMonth', { amount: format.currency(contract.monthly_amount) });
  // Si terminó antes de lo pactado (cancelado), se muestra cuándo, sin reemplazar la fecha de
  // fin pactada, que sirve si se reactiva (QA-32)
  const endedEarly =
    contract.ended_at && (!contract.end_date || contract.ended_at.slice(0, 10) < contract.end_date)
      ? t('history.endedEarly', { date: format.mediumDate(new Date(contract.ended_at)) })
      : null;
  const endedLine = endedEarly ? (
    <Text variant="caption" color={colors.semantic.warning.text}>
      {endedEarly}
    </Text>
  ) : null;

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {isTenant ? (
        <PropertyThumb url={coverPhotoUrl(property?.photos ?? [])} size={50} />
      ) : tenant ? (
        <Avatar name={tenant.name} lastName={tenant.last_name} photoUrl={tenant.profile_photo} size={44} />
      ) : null}

      <View style={styles.text}>
        {isTenant ? (
          <>
            <Text variant="bodySmall" weight="semibold" numberOfLines={2}>
              {property?.title}
            </Text>
            {owner ? (
              <Text variant="caption" color={colors.text.secondary}>
                {t('history.owner', { name: `${owner.name} ${owner.last_name}` })}
              </Text>
            ) : null}
            <Text variant="caption" color={colors.text.secondary}>
              {`${dates} · ${price}`}
            </Text>
            {endedLine}
          </>
        ) : (
          <>
            <Text variant="bodySmall" weight="semibold" numberOfLines={2}>
              {tenant ? `${tenant.name} ${tenant.last_name}` : t('history.unknownTenant')}
            </Text>
            {showProperty && property ? (
              <Text variant="caption" color={colors.text.secondary} numberOfLines={1}>
                {property.title}
              </Text>
            ) : null}
            <Text variant="caption" color={colors.text.secondary}>
              {dates}
            </Text>
            {endedLine}
            <Text variant="caption" color={colors.text.secondary}>
              {price}
            </Text>
          </>
        )}
        {pendingReview ? (
          <View style={styles.badge}>
            <Badge label={t('history.pendingReview')} tone="warning" />
          </View>
        ) : null}
      </View>

      <IconChevronRight size={15} color={colors.text.mutedIcon} />
    </Pressable>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      padding: 11,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    text: { flex: 1, gap: 3 },
    badge: { alignSelf: 'flex-start', marginTop: 3 },
    pressed: { opacity: 0.85 },
  });
