import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Badge, EmptyState, Fab, FilterTabs, IconFileText, IconHome, IconPlus, IconTool, Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { useTheme } from '@/theme';

import { useBadgeLabel } from '../hooks/useBadgeLabel';
import { useOwnerPanel } from '../hooks/useOwnerPanel';
import type { OwnerFilter, OwnerPanelItem } from '../types';
import { PanelLayout } from './PanelLayout';
import { PropertyListItem } from './PropertyListItem';

const FILTERS: Record<OwnerFilter, (item: OwnerPanelItem) => boolean> = {
  all: () => true,
  occupied: (item) => item.status === 'ocupada',
  available: (item) => item.status === 'publicada',
};

// Panel del propietario (mockup prop_panel_propiedades)
export function OwnerPanel({ ownerId }: { ownerId: string }) {
  const { t } = useTranslation('properties');
  const { colors } = useTheme();
  const format = useFormatters();
  const badgeLabel = useBadgeLabel();
  const { data, error, isLoading, refetch } = useOwnerPanel(ownerId);
  const [filter, setFilter] = useState<OwnerFilter>('all');

  const goToNew = () => router.push('/properties/new');
  const visible = data?.items.filter(FILTERS[filter]) ?? [];

  return (
    <PanelLayout
      eyebrow={t('panel.owner.eyebrow')}
      title={t('panel.owner.title', { count: data?.stats.total ?? 0 })}
      stats={[
        { key: 'occupied', value: String(data?.stats.occupied ?? 0), label: t('panel.owner.stats.occupied') },
        { key: 'available', value: String(data?.stats.available ?? 0), label: t('panel.owner.stats.available') },
        { key: 'income', value: format.currency(data?.stats.monthlyIncome ?? 0), label: t('panel.owner.stats.income') },
      ]}
      filters={
        <FilterTabs
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: t('panel.owner.filters.all') },
            { value: 'occupied', label: t('panel.owner.filters.occupied') },
            { value: 'available', label: t('panel.owner.filters.available') },
          ]}
        />
      }
      isLoading={isLoading}
      error={error}
      hasData={!!data}
      onRetry={refetch}
      fab={<Fab icon={IconPlus} accessibilityLabel={t('panel.owner.publish')} onPress={goToNew} />}
    >
      {data?.items.length === 0 ? (
        <EmptyState
          icon={IconHome}
          title={t('panel.owner.empty.title')}
          message={t('panel.owner.empty.message')}
          action={{ label: t('panel.owner.publish'), onPress: goToNew }}
        />
      ) : visible.length === 0 ? (
        <Text variant="body" color={colors.text.secondary}>
          {t('panel.emptyFilter')}
        </Text>
      ) : (
        visible.map((item) => {
          const badge = badgeLabel(item.badge);
          const price = t('panel.perMonth', { price: format.currency(item.monthlyPrice) });
          const { contractId } = item;
          const actions =
            item.status === 'ocupada'
              ? [
                  {
                    key: 'contract',
                    icon: IconFileText,
                    label: t('panel.actions.contract'),
                    onPress: contractId ? () => router.push({ pathname: '/contracts/[id]', params: { id: contractId } }) : undefined,
                  },
                  {
                    key: 'tickets',
                    icon: IconTool,
                    label: t('panel.actions.tickets'),
                    onPress: contractId
                      ? () => router.push({ pathname: '/contracts/[id]/tickets', params: { id: contractId } })
                      : undefined,
                  },
                ]
              : [];

          return (
            <PropertyListItem
              key={item.id}
              title={item.title}
              photoUrl={item.photoUrl}
              badge={<Badge label={badge.label} tone={badge.tone} />}
              details={item.place ? [item.place, price] : [price]}
              actions={actions}
              dashed={item.status === 'publicada'}
              onPress={() => router.push({ pathname: '/properties/[id]', params: { id: item.id } })}
            />
          );
        })
      )}
    </PanelLayout>
  );
}
