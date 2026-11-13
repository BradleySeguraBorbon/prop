import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { IconBell, IconBuilding, IconCrown, IconHistory, IconHomePlus } from '@/components/ui';
import { useUnreadCount } from '@/features/notifications/hooks/useUnreadCount';

import { useOwnerHome } from '../hooks/useOwnerHome';
import { HeroCard, HeroLink, HeroStat } from './HeroCard';
import { HomeScaffold } from './HomeScaffold';
import { PendingList } from './PendingList';
import { QuickActions } from './QuickActions';

// Inicio del propietario (mockup 0. Global/Home/prop_home_propietario)
export function OwnerHome({ ownerId }: { ownerId: string }) {
  const { t } = useTranslation('home');
  const { data, error, isLoading, refetch } = useOwnerHome(ownerId);
  const unread = useUnreadCount();

  return (
    <HomeScaffold title={t('owner.title')} isLoading={isLoading} error={error} hasData={!!data} onRetry={refetch}>
      {data ? (
        <>
          <HeroCard>
            <View style={styles.stats}>
              <HeroStat value={data.stats.total} label={t('owner.stats.total')} />
              <HeroStat value={data.stats.occupied} label={t('owner.stats.occupied')} />
              <HeroStat value={data.stats.available} label={t('owner.stats.available')} />
            </View>
            <HeroLink icon={IconHomePlus} label={t('owner.publish')} onPress={() => router.push('/properties/new')} />
          </HeroCard>

          <QuickActions
            actions={[
              { key: 'panel', icon: IconBuilding, label: t('quickActions.panel'), onPress: () => router.navigate('/properties') },
              {
                key: 'notifications',
                icon: IconBell,
                label: t('quickActions.notifications'),
                badge: unread,
                badgeTone: 'alert',
                onPress: () => router.navigate('/notifications'),
              },
              { key: 'history', icon: IconHistory, label: t('quickActions.history'), onPress: () => router.push('/contracts/history') },
              { key: 'plans', icon: IconCrown, label: t('quickActions.plans'), onPress: () => router.push('/plans') },
            ]}
          />

          <PendingList items={data.pending} />
        </>
      ) : null}
    </HomeScaffold>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10 },
});
