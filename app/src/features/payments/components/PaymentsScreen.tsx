import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';

import { EmptyState, FilterPills, IconAlertCircle, IconCash, IconLock, InfoIndicator, Screen, Text, TitleHeader } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { InactivePlanNotice } from '@/features/subscriptions/components/InactivePlanNotice';
import { today, toISODate } from '@/lib/dates';
import { translateError } from '@/lib/errors';
import { spacing, useStyles, useTheme, type Theme } from '@/theme';

import { confirmPayment, markPaymentPaid, rejectPayment, reportPayment, type Payment, type PaymentsScreenData } from '../api';
import { usePaymentAction } from '../hooks/usePaymentAction';
import { usePaymentsScreen } from '../hooks/usePaymentsScreen';
import {
  displayStatus,
  matchesOwnerFilter,
  matchesTenantFilter,
  nextUnpaid,
  visiblePayments,
  type OwnerFilter,
  type TenantFilter,
} from '../list';
import { EndedContractNotice } from './EndedContractNotice';
import { NextPaymentCard } from './NextPaymentCard';
import { PaymentCard } from './PaymentCard';
import { useMonthLabel } from './useMonthLabel';

/**
 * Seguimiento de pagos (mockups prop_seguimiento_pagos_propietario / _inquilino).
 * Pueden verlo el inquilino y quien tiene `pagos`. El gestor de mantenimiento no:
 * RLS no le devuelve pagos y la pantalla lo bloquea.
 */
export function PaymentsScreen({ contractId }: { contractId: string }) {
  const { t } = useTranslation('payments');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { data, error, isLoading, refetch } = usePaymentsScreen(contractId);

  if (!data) {
    return (
      <Screen header={<TitleHeader title={t('title')} />} flush>
        {data === null ? (
          <EmptyState icon={IconCash} title={t('notFound')} />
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
  const counterpart = isTenant ? contract.property.owner : contract.tenant;
  const subtitle = [contract.property.title, counterpart ? `${counterpart.name} ${counterpart.last_name}` : null]
    .filter(Boolean)
    .join(' · ');
  const header = <TitleHeader title={t('title')} subtitle={subtitle} />;

  if (!isTenant && !data.canManage) {
    return (
      <Screen header={header} flush>
        <EmptyState icon={IconLock} title={t('forbidden')} />
      </Screen>
    );
  }

  return (
    <Screen header={header} scroll>
      {isTenant ? <TenantPayments data={data} onChanged={refetch} /> : <OwnerPayments data={data} onChanged={refetch} />}
    </Screen>
  );
}

type VariantProps = { data: PaymentsScreenData; onChanged: () => void };

// Dueño o gestor con `pagos`: indicadores, filtros y la lista con sus acciones
function OwnerPayments({ data, onChanged }: VariantProps) {
  const { t } = useTranslation('payments');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const monthLabel = useMonthLabel();
  const [filter, setFilter] = useState<OwnerFilter>('all');
  const { run, pendingId, error } = usePaymentAction(onChanged);

  const todayISO = toISODate(today());
  const rows = visiblePayments(data.payments, todayISO).map((payment) => ({ payment, status: displayStatus(payment, todayISO) }));
  const paid = data.payments.filter((payment) => payment.status === 'pagado').length;
  const toConfirm = data.payments.filter((payment) => payment.status === 'por_confirmar').length;
  const shown = rows.filter((row) => matchesOwnerFilter(row.status, filter));
  const canAct = data.canManage && data.isActive;

  function confirmReject(payment: Payment) {
    Alert.alert(t('dialogs.reject.title'), t('dialogs.reject.message'), [
      { text: t('dialogs.keep'), style: 'cancel' },
      { text: t('dialogs.reject.confirm'), style: 'destructive', onPress: () => run(payment.id, () => rejectPayment(payment.id)) },
    ]);
  }

  function confirmPaymentReport(payment: Payment) {
    Alert.alert(t('dialogs.confirm.title'), t('dialogs.confirm.message', { month: monthLabel(payment.billing_month) }), [
      { text: t('dialogs.keep'), style: 'cancel' },
      { text: t('dialogs.confirm.confirm'), onPress: () => run(payment.id, () => confirmPayment(payment.id)) },
    ]);
  }

  function confirmMarkPaid(payment: Payment) {
    Alert.alert(t('dialogs.markPaid.title'), t('dialogs.markPaid.message', { month: monthLabel(payment.billing_month) }), [
      { text: t('dialogs.keep'), style: 'cancel' },
      { text: t('dialogs.markPaid.confirm'), onPress: () => run(payment.id, () => markPaymentPaid(payment.id)) },
    ]);
  }

  return (
    <View style={styles.content}>
      <View style={styles.indicators}>
        <InfoIndicator color={colors.semantic.success.dot} label={t('indicators.paid', { count: paid })} />
        {toConfirm > 0 ? (
          <InfoIndicator color={colors.semantic.warning.dot} label={t('indicators.toConfirm', { count: toConfirm })} />
        ) : null}
      </View>

      <FilterPills<OwnerFilter>
        options={[
          { value: 'all', label: t('filters.all') },
          { value: 'pending', label: t('filters.pending') },
          { value: 'paid', label: t('filters.paid') },
        ]}
        value={filter}
        onChange={setFilter}
        inset={spacing.screenX * 1.5}
      />

      {data.contract.status === 'finalizado' ? <EndedContractNotice /> : null}
      {!data.isActive ? <InactivePlanNotice /> : null}
      {error ? (
        <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <PaymentList empty={shown.length === 0}>
        {shown.map(({ payment, status }) => (
          <PaymentCard
            key={payment.id}
            payment={payment}
            status={status}
            canAct={canAct}
            busy={pendingId === payment.id}
            onConfirm={() => confirmPaymentReport(payment)}
            onReject={() => confirmReject(payment)}
            onMarkPaid={() => confirmMarkPaid(payment)}
          />
        ))}
      </PaymentList>
    </View>
  );
}

// Inquilino: próximo pago con su aviso arriba, y el historial con filtros por año
function TenantPayments({ data, onChanged }: VariantProps) {
  const { t } = useTranslation('payments');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [filter, setFilter] = useState<TenantFilter>('all');
  const { run, pendingId, error } = usePaymentAction(onChanged);

  const todayISO = toISODate(today());
  const next = nextUnpaid(data.payments);
  const ended = data.contract.status === 'finalizado';
  const year = today().getFullYear();
  const history = visiblePayments(data.payments, todayISO)
    .filter((payment) => payment.id !== next?.id)
    .filter((payment) => matchesTenantFilter(payment, filter, year));
  const paid = data.payments.filter((payment) => payment.status === 'pagado').length;

  return (
    <View style={styles.content}>
      {ended ? <EndedContractNotice /> : null}
      {!data.isActive ? <InactivePlanNotice /> : null}
      {/* Terminado el contrato no hay "próximo pago": la tarjeta solo queda si sobró una cuota por avisar */}
      {ended && !next ? null : (
        <NextPaymentCard
          payment={next}
          isActive={data.isActive}
          busy={next !== null && pendingId === next.id}
          onReport={(paidOn, reference) => next && run(next.id, () => reportPayment(next.id, paidOn, reference))}
        />
      )}
      {error ? (
        <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text variant="sectionTitle" weight="semibold">
            {t('history')}
          </Text>
          <InfoIndicator color={colors.semantic.success.dot} label={t('indicators.paid', { count: paid })} />
        </View>
        <FilterPills<TenantFilter>
          options={[
            { value: 'all', label: t('filters.all') },
            { value: 'thisYear', label: t('filters.thisYear') },
            { value: 'lastYear', label: t('filters.lastYear') },
          ]}
          value={filter}
          onChange={setFilter}
          inset={spacing.screenX * 1.5}
        />
      </View>

      <PaymentList empty={history.length === 0}>
        {history.map((payment) => (
          <PaymentCard
            key={payment.id}
            payment={payment}
            status={displayStatus(payment, todayISO)}
            canAct={false}
            busy={false}
            onConfirm={() => {}}
            onReject={() => {}}
            onMarkPaid={() => {}}
          />
        ))}
      </PaymentList>
    </View>
  );
}

function PaymentList({ empty, children }: { empty: boolean; children: React.ReactNode }) {
  const { t } = useTranslation('payments');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return empty ? (
    <Text variant="bodySmall" color={colors.text.muted} style={styles.empty}>
      {t('empty')}
    </Text>
  ) : (
    <View style={styles.list}>{children}</View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

const createStyles = (_theme: Theme) =>
  StyleSheet.create({
    content: { gap: 16 },
    indicators: { flexDirection: 'row', gap: 14 },
    section: { gap: 10 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    list: { gap: 10 },
    empty: { textAlign: 'center', paddingVertical: 16 },
  });
