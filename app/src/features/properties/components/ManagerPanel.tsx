import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Badge, EmptyState, FilterTabs, IconBuilding, IconFileText, IconTool, Text } from '@/components/ui';
import { useTheme } from '@/theme';

import { useManagerPanel } from '../hooks/useManagerPanel';
import { useRespondInvitation } from '../hooks/useRespondInvitation';
import type { ManagerFilter, ManagerPanelItem } from '../types';
import { InvitationCard } from './InvitationCard';
import { PanelLayout } from './PanelLayout';
import { PropertyListItem } from './PropertyListItem';

const FILTERS: Record<ManagerFilter, (item: ManagerPanelItem) => boolean> = {
  all: () => true,
  withTickets: (item) => item.openTickets > 0,
  clear: (item) => item.openTickets === 0,
};

// Panel del gestor (mockup prop_panel_propiedades_gestor), con sus invitaciones pendientes arriba
export function ManagerPanel({ managerId }: { managerId: string }) {
  const { t } = useTranslation();
  const { t: tProperties } = useTranslation('properties');
  const { colors } = useTheme();
  const { data, error, isLoading, refetch } = useManagerPanel(managerId);
  const { respond, pendingId, error: respondError } = useRespondInvitation(refetch);
  // Filtro pedido al navegar (ej. "Con tickets" desde el inicio). Se aplica cuando cambia
  // el parámetro y después se limpia, para que pedirlo otra vez con la pestaña ya abierta
  // lo vuelva a aplicar.
  const { filter: filterParam } = useLocalSearchParams<{ filter?: string }>();
  const requested = (Object.keys(FILTERS) as ManagerFilter[]).find((key) => key === filterParam);
  const [filter, setFilter] = useState<ManagerFilter>(requested ?? 'all');
  const [seenParam, setSeenParam] = useState(filterParam);
  if (filterParam !== seenParam) {
    setSeenParam(filterParam);
    if (requested) setFilter(requested);
  }
  useEffect(() => {
    if (filterParam) router.setParams({ filter: undefined });
  }, [filterParam]);

  const items = data?.items ?? [];
  const invitations = data?.invitations ?? [];
  const visible = items.filter(FILTERS[filter]);

  return (
    <PanelLayout
      eyebrow={tProperties('panel.manager.eyebrow')}
      title={tProperties('panel.manager.title', { count: items.length })}
      stats={[
        { key: 'open', value: String(data?.stats.open ?? 0), label: tProperties('panel.manager.stats.open') },
        { key: 'inProgress', value: String(data?.stats.inProgress ?? 0), label: tProperties('panel.manager.stats.inProgress') },
        { key: 'visitsToday', value: String(data?.stats.visitsToday ?? 0), label: tProperties('panel.manager.stats.visitsToday') },
      ]}
      filters={
        <FilterTabs
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: tProperties('panel.manager.filters.all') },
            { value: 'withTickets', label: tProperties('panel.manager.filters.withTickets') },
            { value: 'clear', label: tProperties('panel.manager.filters.clear') },
          ]}
        />
      }
      isLoading={isLoading}
      error={error}
      hasData={!!data}
      onRetry={refetch}
    >
      {invitations.length > 0 ? (
        <View style={styles.section}>
          <Text variant="sectionTitle" weight="semibold">
            {tProperties('invitations.title')}
          </Text>
          {respondError ? (
            <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
              {respondError}
            </Text>
          ) : null}
          {invitations.map((invitation) => (
            <InvitationCard
              key={invitation.assignmentId}
              invitation={invitation}
              busy={pendingId === invitation.assignmentId}
              disabled={pendingId !== null}
              onAccept={() => respond(invitation.assignmentId, 'activo')}
              onReject={() => respond(invitation.assignmentId, 'rechazado')}
            />
          ))}
        </View>
      ) : null}

      {items.length === 0 ? (
        invitations.length === 0 ? (
          <EmptyState
            icon={IconBuilding}
            title={tProperties('panel.manager.empty.title')}
            message={tProperties('panel.manager.empty.message')}
          />
        ) : null
      ) : visible.length === 0 ? (
        <Text variant="body" color={colors.text.secondary}>
          {tProperties('panel.emptyFilter')}
        </Text>
      ) : (
        visible.map((item) => (
          <PropertyListItem
            key={item.assignmentId}
            title={item.title}
            photoUrl={item.photoUrl}
            badge={
              item.openTickets > 0 ? (
                <Badge label={tProperties('badge.tickets', { count: item.openTickets })} tone="warning" />
              ) : (
                <Badge label={tProperties('badge.clear')} tone="success" />
              )
            }
            details={[item.ownerName, item.place].filter((detail): detail is string => !!detail)}
            tag={
              <Badge
                label={t(`managerRoles.${item.role}`)}
                tone={item.role === 'coadministrador' ? 'info' : 'neutral'}
                dot={false}
              />
            }
            // Tickets y Contrato, solo si hay un contrato activo. Tickets abre en "Asignados a mí".
            actions={[
              {
                key: 'tickets',
                icon: IconTool,
                label: tProperties('panel.actions.tickets'),
                onPress: item.contractId
                  ? () =>
                      router.push({
                        pathname: '/contracts/[id]/tickets',
                        params: { id: item.contractId as string, filter: 'mine' },
                      })
                  : undefined,
              },
              {
                key: 'contract',
                icon: IconFileText,
                label: tProperties('panel.actions.contract'),
                onPress: item.contractId
                  ? () => router.push({ pathname: '/contracts/[id]', params: { id: item.contractId as string } })
                  : undefined,
              },
            ]}
            onPress={() => router.push({ pathname: '/properties/[id]', params: { id: item.id } })}
          />
        ))
      )}
    </PanelLayout>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10, marginBottom: 8 },
});
