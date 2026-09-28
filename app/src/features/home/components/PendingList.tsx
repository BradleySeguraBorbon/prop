import { useTranslation } from 'react-i18next';

import type { PendingItem } from '../types';
import { ActivityList, type ActivityEntry } from './ActivityList';

// "Pendientes" del propietario y del gestor: arma el texto de cada elemento según su tipo
export function PendingList({ items }: { items: PendingItem[] }) {
  const { t } = useTranslation('home');

  const entries = items.map((item): ActivityEntry => {
    switch (item.kind) {
      case 'openTickets':
        return { key: item.key, tone: 'alert', title: t('pending.openTickets', { count: item.count }), subtitle: item.property };
      case 'unassignedTickets':
        return { key: item.key, tone: 'alert', title: t('pending.unassignedTickets', { count: item.count }), subtitle: item.property };
      case 'overduePayment':
        return { key: item.key, tone: 'warning', title: t('pending.overduePayment'), subtitle: item.property };
      case 'paymentToConfirm':
        return { key: item.key, tone: 'info', title: t('pending.paymentToConfirm'), subtitle: item.property };
      case 'visitToday':
        return {
          key: item.key,
          tone: 'warning',
          title: t('pending.visitToday'),
          subtitle: t('pending.visitDetail', { property: item.property, ticket: item.ticket }),
        };
      case 'invitations':
        return {
          key: item.key,
          tone: 'info',
          title: t('pending.invitations', { count: item.count }),
          subtitle: t('pending.invitationsDetail'),
        };
    }
  });

  return <ActivityList title={t('pending.title')} entries={entries} emptyText={t('pending.empty')} />;
}
