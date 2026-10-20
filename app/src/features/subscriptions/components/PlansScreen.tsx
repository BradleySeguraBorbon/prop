import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  EmptyState,
  Header,
  IconAlertCircle,
  IconBuilding,
  IconCheck,
  IconChevronRight,
  Screen,
  SegmentedControl,
  Text,
} from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { translateError } from '@/lib/errors';
import { useFormatters } from '@/lib/format';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

import { usePlans } from '../hooks/usePlans';
import { RECOMMENDED, type Period } from '../plans';
import { PlanCard } from './PlanCard';

const INCLUDES = ['contracts', 'payments', 'tickets', 'managers'] as const;

// Planes del propietario (mockup prop_planes_propietario, adaptado a Básico, Pro y Max por cantidad de propiedades)
export function PlansScreen() {
  const { t } = useTranslation('subscriptions');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const { profile } = useAuth();
  const { data, error, isLoading, refetch } = usePlans(profile?.id ?? '');
  const [chosenPeriod, setChosenPeriod] = useState<Period | null>(null);

  const header = <Header title={t('plans.title')} fallbackHref="/settings" />;

  if (!data) {
    return (
      <Screen header={header}>
        {isLoading || !error ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('plans.loadError')}
            message={translateError(error)}
            action={{ label: tCommon('actions.retry'), onPress: refetch }}
          />
        )}
      </Screen>
    );
  }

  const { families, subscription, managedCount } = data;
  // Abre en el período que ya paga el propietario; sin plan, en el mensual
  const period = chosenPeriod ?? subscription?.period ?? 'monthly';

  const status = subscription
    ? t(subscription.inGrace ? 'plans.currentGrace' : 'plans.currentUntil', {
        plan: t(`plans.names.${families.find((family) => family.name === subscription.planName)?.key ?? 'basic'}`),
        date: format.mediumDate(subscription.endDate),
      })
    : t('plans.none');

  return (
    <Screen header={header} flush>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Text variant="h2">{t('plans.heading')}</Text>
          <Text variant="bodySmall" color={colors.text.secondary} style={styles.centered}>
            {status}
          </Text>
        </View>

        {subscription ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/plans/properties')}
            style={({ pressed }) => [styles.managed, pressed && styles.pressed]}
          >
            <IconBuilding size={20} color={colors.text.onTint} />
            <View style={styles.managedText}>
              <Text variant="body" weight="medium">
                {t('plans.managed.title')}
              </Text>
              <Text variant="caption" color={colors.text.secondary}>
                {t('plans.managed.count', { used: managedCount, limit: subscription.units })}
              </Text>
            </View>
            <Text variant="caption" weight="medium" color={colors.text.link}>
              {t('plans.managed.action')}
            </Text>
            <IconChevronRight size={16} color={colors.text.muted} />
          </Pressable>
        ) : null}

        <SegmentedControl
          value={period}
          onChange={setChosenPeriod}
          options={[
            { value: 'monthly', label: t('plans.period.monthly') },
            { value: 'yearly', label: t('plans.period.yearly') },
          ]}
        />

        <View style={styles.plans}>
          {families.map((family) => {
            const plan = period === 'yearly' ? family.yearly : family.monthly;
            return (
              <PlanCard
                key={family.key}
                family={family}
                period={period}
                recommended={family.key === RECOMMENDED}
                isCurrent={subscription?.planId === plan?.id}
                onChoose={() => plan && router.push({ pathname: '/checkout', params: { planId: plan.id } })}
              />
            );
          })}
        </View>

        <View style={styles.includes}>
          <Text variant="body" weight="semibold">
            {t('plans.includes.title')}
          </Text>
          {INCLUDES.map((item) => (
            <View key={item} style={styles.includeRow}>
              <IconCheck size={16} color={colors.semantic.success.dot} />
              <Text variant="bodySmall" style={styles.includeText}>
                {t(`plans.includes.${item}`)}
              </Text>
            </View>
          ))}
          <Text variant="caption" color={colors.text.muted}>
            {t('plans.free')}
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    content: { gap: 16, paddingHorizontal: spacing.screenX * 1.5, paddingTop: spacing.sectionY * 1.5, paddingBottom: 40 },
    intro: { alignItems: 'center', gap: 4 },
    centered: { textAlign: 'center' },
    managed: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: radii.card,
      backgroundColor: colors.surface.card,
      boxShadow: shadows.card,
    },
    managedText: { flex: 1, gap: 1 },
    pressed: { opacity: 0.8 },
    plans: { gap: 14 },
    includes: { gap: 8, padding: 14, borderRadius: radii.card, backgroundColor: colors.surface.card, boxShadow: shadows.card },
    includeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    includeText: { flex: 1 },
  });
