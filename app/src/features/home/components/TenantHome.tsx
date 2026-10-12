import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, IconClock, IconSearch, IconStar, IconTool, Text } from '@/components/ui';
import type { ActiveContract } from '@/features/contracts/api';
import { useEventText } from '@/features/contracts/hooks/useEventText';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { useTenantHome } from '../hooks/useTenantHome';
import { ActivityList, type ActivityEntry, type ActivityTone } from './ActivityList';
import { HeroCard } from './HeroCard';
import { HomeScaffold } from './HomeScaffold';
import { QuickActions } from './QuickActions';

type Data = NonNullable<ReturnType<typeof useTenantHome>['data']>;

const EVENT_TONE: Record<Data['events'][number]['event_type'], ActivityTone> = {
  pago: 'success',
  ticket: 'alert',
  contrato: 'info',
  evento: 'info',
};

// Inicio del inquilino con contrato activo (mockup 0. Global/Home/prop_home_inquilino_contrato_activo)
export function TenantHome({ contract }: { contract: ActiveContract }) {
  const { t } = useTranslation('home');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const eventText = useEventText();
  const { data, error, isLoading, refetch } = useTenantHome(contract);

  const place = [contract.property.title, contract.property.location?.locality].filter(Boolean).join(', ');

  const dueTitle = (next: Data['nextPayment']) => {
    if (!next) return t('tenant.noUpcoming');
    if (next.daysLeft <= 0) return t('tenant.dueToday');
    if (next.daysLeft === 1) return t('tenant.dueTomorrow');
    return t('tenant.dueInDays', { count: next.daysLeft });
  };

  const activity = (data?.events ?? []).map(
    (event): ActivityEntry => ({
      key: event.id,
      title: eventText(event),
      subtitle: format.shortDate(new Date(event.created_at)),
      tone: EVENT_TONE[event.event_type],
    }),
  );

  return (
    <HomeScaffold title={t('tenant.title')} isLoading={isLoading} error={error} hasData={!!data} onRetry={refetch}>
      {data ? (
        <>
          <HeroCard>
            <View style={styles.topRow}>
              <Text variant="body" color={colors.brand[100]} style={styles.place}>
                {place}
              </Text>
              <View style={[styles.badge, data.hasOverdue && styles.overdueBadge]}>
                <Text
                  variant="caption"
                  weight="medium"
                  color={data.hasOverdue ? colors.semantic.warning.text : colors.semantic.success.text}
                >
                  {t(data.hasOverdue ? 'tenant.overdue' : 'tenant.upToDate')}
                </Text>
              </View>
            </View>

            <View style={styles.due}>
              <Text variant="h2" color={colors.text.onBrand}>
                {dueTitle(data.nextPayment)}
              </Text>
              {data.nextPayment ? (
                <Text variant="body" color={colors.brand[100]}>
                  {t('tenant.dueDetail', {
                    amount: format.currency(contract.monthly_amount),
                    date: format.dayMonth(data.nextPayment.date),
                  })}
                </Text>
              ) : null}
            </View>

            <View style={styles.actions}>
              <Button
                label={t('tenant.viewContract')}
                variant="onBrand"
                style={styles.action}
                onPress={() => router.navigate('/contract')}
              />
              <Button
                label={t('tenant.viewPayments')}
                variant="onBrandSubtle"
                style={styles.action}
                onPress={() => router.push({ pathname: '/contracts/[id]/payments', params: { id: contract.id } })}
              />
            </View>
          </HeroCard>

          <QuickActions
            actions={[
              {
                key: 'tickets',
                icon: IconTool,
                label: t('quickActions.tickets'),
                badge: data.openTickets,
                badgeTone: 'alert',
                onPress: () => router.push({ pathname: '/contracts/[id]/tickets', params: { id: contract.id } }),
              },
              {
                key: 'logbook',
                icon: IconClock,
                label: t('quickActions.logbook'),
                onPress: () => router.push({ pathname: '/contracts/[id]/logbook', params: { id: contract.id } }),
              },
              // Las reseñas son de contratos terminados: el historial marca las pendientes
              { key: 'reviews', icon: IconStar, label: t('quickActions.reviews'), onPress: () => router.push('/contracts/history') },
              { key: 'search', icon: IconSearch, label: t('quickActions.search'), neutral: true, onPress: () => router.push('/search') },
            ]}
          />

          <ActivityList title={t('tenant.recentActivity')} entries={activity} emptyText={t('tenant.noActivity')} />
        </>
      ) : null}
    </HomeScaffold>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    place: { flex: 1 },
    badge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: radii.pill,
      backgroundColor: colors.semantic.success.bg,
    },
    overdueBadge: { backgroundColor: colors.semantic.warning.bg },
    due: { gap: 4 },
    actions: { flexDirection: 'row', gap: 10 },
    action: { flex: 1, minHeight: 42 },
  });
