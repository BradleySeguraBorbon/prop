import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  Button,
  EmptyState,
  Header,
  IconAlertCircle,
  IconCreditCard,
  IconDeviceMobile,
  IconLock,
  IconSparkles,
  Screen,
  Stepper,
  Text,
} from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { translateError } from '@/lib/errors';
import { useFormatters } from '@/lib/format';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

import { useCheckout } from '../hooks/useCheckout';
import { usePlans } from '../hooks/usePlans';
import { checkoutTotal, periodOf, groupPlans, type PaymentMethod } from '../plans';
import { backToPlans } from '../navigation';

const MAX_EXTRA_UNITS = 20;
const METHODS = [
  { value: 'tarjeta', icon: IconCreditCard },
  { value: 'sinpe_movil', icon: IconDeviceMobile },
] as const;

// Confirmar pago (mockup prop_checkout). Sin campos de tarjeta: los captura la pasarela, no la app
export function CheckoutScreen({ planId }: { planId: string }) {
  const { t } = useTranslation('subscriptions');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const { profile } = useAuth();
  const { data, error, isLoading, refetch } = usePlans(profile?.id ?? '');
  const { pay, isPaying, error: payError } = useCheckout();
  const [method, setMethod] = useState<PaymentMethod>('tarjeta');
  const [extraUnits, setExtraUnits] = useState<number | null>(null);

  const header = <Header title={t('checkout.title')} fallbackHref="/plans" />;
  const plan = data?.plans.find((candidate) => candidate.id === planId);

  if (!data || !plan) {
    return (
      <Screen header={header}>
        {data ? (
          <EmptyState icon={IconAlertCircle} title={t('checkout.notFound')} action={{ label: t('checkout.change'), onPress: () => backToPlans() }} />
        ) : isLoading || !error ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('checkout.loadError')}
            message={translateError(error)}
            action={{ label: tCommon('actions.retry'), onPress: refetch }}
          />
        )}
      </Screen>
    );
  }

  const family = groupPlans(data.plans).find((candidate) => candidate.name === plan.name);
  const period = periodOf(plan);
  const periodLabel = t(period === 'yearly' ? 'plans.perYear' : 'plans.perMonth');
  const allowsExtras = plan.extra_unit_price > 0;
  // No se puede pagar un plan que cubra menos de lo que ya se gestiona
  const minExtras = Math.max(0, data.managedCount - plan.included_units);
  const extras = allowsExtras ? Math.max(minExtras, extraUnits ?? minExtras) : 0;
  const total = checkoutTotal(plan, extras);

  return (
    <Screen header={header} flush>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.planCard}>
          <View style={styles.planIcon}>
            <IconSparkles size={20} color={colors.text.onBrand} />
          </View>
          <View style={styles.planText}>
            <Text variant="body" weight="semibold" color={colors.text.onTint}>
              {t('checkout.plan', { plan: t(`plans.names.${family?.key ?? 'basic'}`) })}
            </Text>
            <Text variant="caption" color={colors.text.onTint}>
              {t(`checkout.period.${period}`, { days: plan.billing_days_interval })}
            </Text>
          </View>
          <Pressable accessibilityRole="link" hitSlop={8} onPress={() => backToPlans()}>
            <Text variant="caption" weight="medium" color={colors.text.link}>
              {t('checkout.change')}
            </Text>
          </Pressable>
        </View>

        {allowsExtras ? (
          <View style={styles.section}>
            <Stepper
              label={t('checkout.extras.label')}
              value={extras}
              valueLabel={t('checkout.extras.value', { count: extras })}
              min={minExtras}
              max={MAX_EXTRA_UNITS}
              onChange={setExtraUnits}
            />
            <Text variant="caption" color={colors.text.muted}>
              {t('checkout.extras.hint', { price: `${format.currency(plan.extra_unit_price)} ${periodLabel}` })}
            </Text>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text variant="body" weight="semibold">
            {t('checkout.method.title')}
          </Text>
          {METHODS.map(({ value, icon: Icon }) => {
            const selected = method === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setMethod(value)}
                style={[styles.method, selected && styles.methodSelected]}
              >
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected ? <View style={styles.radioDot} /> : null}
                </View>
                <Icon size={20} color={selected ? colors.text.onTint : colors.text.secondary} />
                <Text variant="body" weight="medium">
                  {t(`checkout.method.${value}`)}
                </Text>
              </Pressable>
            );
          })}
          <Text variant="caption" color={colors.text.muted}>
            {t('checkout.gatewayNote')}
          </Text>
        </View>

        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <Text variant="bodySmall" color={colors.text.secondary}>
              {t('checkout.summary.plan', { plan: t(`plans.names.${family?.key ?? 'basic'}`) })}
            </Text>
            <Text variant="bodySmall">{format.currency(plan.price)}</Text>
          </View>
          {extras > 0 ? (
            <View style={styles.summaryRow}>
              <Text variant="bodySmall" color={colors.text.secondary}>
                {t('checkout.extras.label')}
              </Text>
              <Text variant="bodySmall">
                {t('checkout.summary.extras', { count: extras, price: format.currency(plan.extra_unit_price) })}
              </Text>
            </View>
          ) : null}
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text variant="body" color={colors.text.secondary}>
              {t('checkout.summary.total')}
            </Text>
            <Text variant="h1">{format.currency(total)}</Text>
          </View>
        </View>

        {payError ? (
          <Text variant="bodySmall" color={colors.priority.high.text} accessibilityRole="alert">
            {payError}
          </Text>
        ) : null}

        <Button
          label={t('checkout.pay', { amount: format.currency(total) })}
          loading={isPaying}
          onPress={() => pay({ planId: plan.id, extraUnits: extras, method })}
        />
        <View style={styles.secure}>
          <IconLock size={12} color={colors.text.muted} />
          <Text variant="micro" color={colors.text.muted}>
            {t('checkout.secure')}
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    content: { gap: 18, paddingHorizontal: spacing.screenX * 1.5, paddingTop: spacing.sectionY * 1.5, paddingBottom: 40 },
    planCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: radii.card,
      backgroundColor: colors.brand[50],
    },
    planIcon: {
      width: 40,
      height: 40,
      borderRadius: radii.control,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.brand[500],
    },
    planText: { flex: 1, gap: 2 },
    section: { gap: 8 },
    method: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: radii.control,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    methodSelected: { borderWidth: 1.5, borderColor: colors.brand[500], backgroundColor: colors.brand[50] },
    radio: {
      width: 18,
      height: 18,
      borderRadius: radii.circle,
      borderWidth: 1.5,
      borderColor: colors.border.default,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioSelected: { borderColor: colors.brand[500] },
    radioDot: { width: 9, height: 9, borderRadius: radii.circle, backgroundColor: colors.brand[500] },
    summary: { gap: 8, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border.default },
    summaryRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
    totalRow: { marginTop: 4 },
    secure: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  });
