import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import {
  EmptyState,
  Fab,
  FilterPills,
  IconAlertCircle,
  IconPlus,
  IconTicket,
  IconTool,
  InfoIndicator,
  Screen,
  Text,
  TitleHeader,
} from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { InactivePlanNotice } from '@/features/subscriptions/components/InactivePlanNotice';
import { translateError } from '@/lib/errors';
import { spacing, useStyles, useTheme, type Theme } from '@/theme';

import type { TicketsScreenData } from '../api';
import { useTicketsScreen } from '../hooks/useTicketsScreen';
import { initialFilter, matchesFilter, sortTickets, VARIANT_FILTERS, type TicketFilter, type TicketsVariant } from '../list';
import { TicketCard } from './TicketCard';
import { TicketFormSheet } from './TicketFormSheet';

type TicketsScreenProps = {
  contractId: string;
  /** Filtro inicial (ej. 'mine' desde el panel del gestor); se ignora si la variante no lo tiene */
  filter?: string;
};

/**
 * Tickets de un contrato (mockups prop_tickets_propietario / _inquilino / _gestor).
 * Pueden verlos el inquilino, el dueño y los gestores con `tickets`.
 */
export function TicketsScreen({ contractId, filter }: TicketsScreenProps) {
  const { t } = useTranslation('tickets');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { data, error, isLoading, refetch } = useTicketsScreen(contractId);

  if (!data) {
    return (
      <Screen header={<TitleHeader title={t('title')} />} flush>
        {data === null ? (
          <EmptyState icon={IconTicket} title={t('notFound')} />
        ) : isLoading || !error ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('loadError')}
            message={translateError(error)}
            action={{ label: tCommon('actions.retry'), onPress: refetch }}
          />
        )}
      </Screen>
    );
  }

  const { contract } = data;
  const isTenant = contract.tenant_id === profile?.id;
  const variant: TicketsVariant = isTenant ? 'tenant' : contract.property.owner_id === profile?.id ? 'owner' : 'manager';
  const counterpart = isTenant ? contract.property.owner : contract.tenant;
  const subtitle = [contract.property.title, counterpart ? `${counterpart.name} ${counterpart.last_name}` : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <Screen header={<TitleHeader title={t('title')} subtitle={subtitle} />} flush>
      {/* La clave reinicia el filtro si cambia la variante o el que llega por parámetro */}
      <TicketList key={`${variant}-${filter ?? ''}`} data={data} variant={variant} filterParam={filter} userId={profile?.id} />
    </Screen>
  );
}

type TicketListProps = {
  data: TicketsScreenData;
  variant: TicketsVariant;
  filterParam: string | undefined;
  userId: string | undefined;
};

function TicketList({ data, variant, filterParam, userId }: TicketListProps) {
  const { t } = useTranslation('tickets');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [filter, setFilter] = useState<TicketFilter>(() => initialFilter(variant, filterParam));
  const [creating, setCreating] = useState<number | null>(null);
  const contractId = data.contract.id;

  const open = data.tickets.filter((ticket) => ticket.status === 'abierto').length;
  const inProgress = data.tickets.filter((ticket) => ticket.status === 'en_progreso').length;
  const shown = sortTickets(data.tickets.filter((ticket) => matchesFilter(ticket, filter, userId)));
  const isOpenContract = data.contract.status === 'activo';
  // Crean el inquilino y quien gestiona tickets: los mismos que ven esta lista
  const canCreate = isOpenContract && data.isActive;

  function openTicket(ticketId: string) {
    router.push({ pathname: '/contracts/[id]/tickets/[ticketId]', params: { id: contractId, ticketId } });
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.indicators}>
          <InfoIndicator color={colors.semantic.warning.dot} label={t('indicators.open', { count: open })} />
          <InfoIndicator color={colors.semantic.info.dot} label={t('indicators.inProgress', { count: inProgress })} />
        </View>

        <FilterPills<TicketFilter>
          options={VARIANT_FILTERS[variant].map((value) => ({ value, label: t(`filters.${value}`) }))}
          value={filter}
          onChange={setFilter}
          inset={spacing.screenX * 1.5}
        />

        {isOpenContract && !data.isActive ? <InactivePlanNotice /> : null}

        {data.tickets.length === 0 ? (
          <EmptyState icon={IconTool} title={t('empty.title')} message={canCreate ? t('empty.message') : undefined} />
        ) : shown.length === 0 ? (
          <Text variant="bodySmall" color={colors.text.muted} style={styles.empty}>
            {t('emptyFilter')}
          </Text>
        ) : (
          <View style={styles.list}>
            {shown.map((ticket) => (
              <TicketCard
                key={ticket.id}
                ticket={ticket}
                isTenant={variant === 'tenant'}
                onPress={() => openTicket(ticket.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {canCreate ? <Fab icon={IconPlus} accessibilityLabel={t('new')} onPress={() => setCreating(Date.now())} /> : null}

      {creating !== null ? (
        <TicketFormSheet
          key={creating}
          visible
          contractId={contractId}
          canSetPriority
          onClose={() => setCreating(null)}
          onSaved={(ticketId) => {
            setCreating(null);
            openTicket(ticketId);
          }}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

const createStyles = (_theme: Theme) =>
  StyleSheet.create({
    // Margen inferior para que el botón flotante no tape la última tarjeta
    content: { gap: 16, paddingHorizontal: spacing.screenX * 1.5, paddingTop: spacing.sectionY * 1.5, paddingBottom: 110 },
    indicators: { flexDirection: 'row', gap: 14 },
    list: { gap: 10 },
    empty: { textAlign: 'center', paddingVertical: 16 },
  });
