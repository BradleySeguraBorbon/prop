import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, DateField, Text, TextField } from '@/components/ui';
import { HeroCard } from '@/features/home/components/HeroCard';
import { today, toISODate } from '@/lib/dates';
import { useFormatters } from '@/lib/format';
import { useTheme } from '@/theme';

import type { Payment } from '../api';
import { useMonthLabel } from './useMonthLabel';

type NextPaymentCardProps = {
  /** Cuota más antigua sin pagar, o null si está al día */
  payment: Payment | null;
  /** Plan vigente: sin él no se puede avisar */
  isActive: boolean;
  busy: boolean;
  onReport: (paidOn: string, reference: string | null) => void;
};

/**
 * Tarjeta de marca del inquilino (mockup prop_seguimiento_pagos_inquilino):
 * la próxima cuota y el formulario para avisar que la pagó. Si ya avisó,
 * muestra que falta la confirmación del propietario.
 */
export function NextPaymentCard({ payment, isActive, busy, onReport }: NextPaymentCardProps) {
  const { t } = useTranslation('payments');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const format = useFormatters();
  const monthLabel = useMonthLabel();
  const [paidOn, setPaidOn] = useState(() => toISODate(today()));
  const [reference, setReference] = useState('');

  if (!payment) {
    return (
      <HeroCard>
        <Text variant="body" weight="semibold" color={colors.text.onBrand}>
          {t('next.upToDate')}
        </Text>
        <Text variant="caption" color={colors.brand[100]}>
          {t('next.upToDateDetail')}
        </Text>
      </HeroCard>
    );
  }

  const reported = payment.reported_at ?? payment.paid_at;

  return (
    <HeroCard>
      <View style={styles.heading}>
        <Text variant="body" weight="semibold" color={colors.text.onBrand}>
          {t('next.title', { month: monthLabel(payment.billing_month) })}
        </Text>
        <Text variant="caption" color={colors.brand[100]}>
          {t('next.detail', { amount: format.currency(payment.amount), date: format.dayMonth(payment.due_date) })}
        </Text>
      </View>

      {payment.status === 'por_confirmar' ? (
        <Text variant="bodySmall" color={colors.text.onBrand}>
          {t('next.awaiting', { date: reported ? format.shortDate(new Date(reported)) : '' })}
        </Text>
      ) : !isActive ? (
        <Text variant="bodySmall" color={colors.brand[100]}>
          {tCommon('errors.propertyInactive')}
        </Text>
      ) : (
        <View style={styles.form}>
          <DateField label={t('next.paidOn')} placeholder={t('next.paidOn')} value={paidOn} onChange={setPaidOn} inlineLabel />
          <TextField
            label={t('next.reference')}
            placeholder={t('next.reference')}
            value={reference}
            onChangeText={setReference}
            hideLabel
          />
          <Button
            label={t('next.submit')}
            variant="onBrand"
            loading={busy}
            onPress={() => onReport(paidOn, reference.trim() || null)}
          />
        </View>
      )}
    </HeroCard>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 2 },
  form: { gap: 8 },
});
