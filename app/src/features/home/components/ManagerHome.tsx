import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { IconBell, IconBuilding, IconCalendar, IconHistory, IconTool } from '@/components/ui';
import { useUnreadCount } from '@/features/notifications/hooks/useUnreadCount';

import { useManagerHome } from '../hooks/useManagerHome';
import { HeroCard, HeroLink, HeroStat } from './HeroCard';
import { HomeScaffold } from './HomeScaffold';
import { PendingList } from './PendingList';
import { QuickActions } from './QuickActions';

// Inicio del gestor (mockup 0. Global/Home/prop_home_gestor)
export function ManagerHome({ managerId }: { managerId: string }) {
  const { t } = useTranslation('home');
  const { data, error, isLoading, refetch } = useManagerHome(managerId);
  const unread = useUnreadCount();

  return (
    <HomeScaffold title={t('manager.title')} isLoading={isLoading} error={error} hasData={!!data} onRetry={refetch}>
      {data ? (
        <>
          <HeroCard>
            <View style={styles.stats}>
              <HeroStat value={data.stats.assigned} label={t('manager.stats.assigned')} />
              <HeroStat value={data.stats.open} label={t('manager.stats.open')} />
              <HeroStat value={data.stats.visitsToday} label={t('manager.stats.visitsToday')} />
            </View>
            {/* Destino: la lista de tickets filtrada por los asignados, cuando exista */}
            <HeroLink icon={IconTool} label={t('manager.assignedTickets')} />
          </HeroCard>

          {/* Agenda no tiene pantalla definida; Historial (contracts/history) se conecta cuando exista */}
          <QuickActions
            actions={[
              { key: 'panel', icon: IconBuilding, label: t('quickActions.panel'), onPress: () => router.navigate('/properties') },
              {
                key: 'notifications',
                icon: IconBell,
                label: t('quickActions.notifications'),
                badge: unread,
                onPress: () => router.navigate('/notifications'),
              },
              { key: 'agenda', icon: IconCalendar, label: t('quickActions.agenda') },
              { key: 'history', icon: IconHistory, label: t('quickActions.history') },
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
