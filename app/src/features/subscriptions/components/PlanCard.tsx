import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Badge, Button, IconSparkles, Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { yearlySavings, type Period, type PlanFamily } from '../plans';

type PlanCardProps = {
  family: PlanFamily;
  period: Period;
  recommended: boolean;
  isCurrent: boolean;
  onChoose: () => void;
};

// Tarjeta de un plan (mockup prop_planes_propietario): precio del período, propiedades que cubre y acción
export function PlanCard({ family, period, recommended, isCurrent, onChoose }: PlanCardProps) {
  const { t } = useTranslation('subscriptions');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();

  const plan = period === 'yearly' ? family.yearly : family.monthly;
  if (!plan) return null;

  const periodLabel = t(period === 'yearly' ? 'plans.perYear' : 'plans.perMonth');
  const savings = period === 'yearly' ? yearlySavings(family) : 0;
  const name = t(`plans.names.${family.key}`);

  return (
    <View style={[styles.card, recommended && styles.recommended]}>
      {recommended ? (
        <View style={styles.ribbon}>
          <Text variant="micro" weight="semibold" color={colors.text.onBrand}>
            {t('plans.recommended')}
          </Text>
        </View>
      ) : null}

      <View style={styles.titleRow}>
        <Text variant="bodyLarge" weight="semibold">
          {name}
        </Text>
        {isCurrent ? (
          <Badge label={t('plans.currentBadge')} tone="neutral" dot={false} />
        ) : recommended ? (
          <IconSparkles size={18} color={colors.brand[500]} />
        ) : null}
      </View>

      <View style={styles.priceRow}>
        <Text variant="h1">{format.currency(plan.price)}</Text>
        <Text variant="bodySmall" color={colors.text.secondary}>
          {periodLabel}
        </Text>
      </View>
      {savings > 0 ? (
        <Text variant="caption" weight="medium" color={colors.semantic.success.text}>
          {t('plans.savings', { amount: format.currency(savings) })}
        </Text>
      ) : null}

      <View style={styles.highlight}>
        <Text variant="bodySmall" weight="medium" color={colors.text.onTint}>
          {t('plans.units', { count: plan.included_units })}
        </Text>
        {plan.extra_unit_price > 0 ? (
          <Text variant="caption" color={colors.text.onTint}>
            {t('plans.extraUnit', { price: format.currency(plan.extra_unit_price), period: periodLabel })}
          </Text>
        ) : null}
      </View>

      <Button
        label={isCurrent ? t('plans.renew') : t('plans.choose', { plan: name })}
        variant={recommended && !isCurrent ? 'primary' : 'secondary'}
        onPress={onChoose}
      />
    </View>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    card: {
      gap: 8,
      padding: 16,
      borderRadius: radii.container,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    recommended: { borderWidth: 1.5, borderColor: colors.brand[500], boxShadow: shadows.card, marginTop: 10 },
    ribbon: {
      position: 'absolute',
      top: -10,
      left: 16,
      paddingVertical: 3,
      paddingHorizontal: 10,
      borderRadius: radii.pill,
      backgroundColor: colors.brand[500],
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
    highlight: { gap: 2, padding: 10, borderRadius: radii.control, backgroundColor: colors.brand[50], marginBottom: 6 },
  });
