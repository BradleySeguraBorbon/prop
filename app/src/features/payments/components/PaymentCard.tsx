import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge, Button, Text, type BadgeTone } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { Payment } from '../api';
import type { PaymentDisplayStatus } from '../list';
import { useMonthLabel } from './useMonthLabel';

const STATUS_TONE: Record<PaymentDisplayStatus, BadgeTone> = {
  pagado: 'success',
  por_confirmar: 'warning',
  atrasado: 'warning',
  pendiente: 'neutral',
};

type PaymentCardProps = {
  payment: Payment;
  status: PaymentDisplayStatus;
  /** Dueño o gestor con `pagos`, con plan vigente: ve las acciones */
  canAct: boolean;
  /** Esta cuota tiene una acción en curso */
  busy: boolean;
  onConfirm: () => void;
  onReject: () => void;
  onMarkPaid: () => void;
};

/**
 * Una cuota en la lista (mockups prop_seguimiento_pagos_*):
 * - por confirmar, para quien gestiona: borde de advertencia, Rechazar y Confirmar pago;
 * - pendiente o atrasada, para quien gestiona: borde discontinuo y "Marcar pagado";
 * - en cualquier otro caso: mes, detalle y la etiqueta de estado.
 */
export function PaymentCard({ payment, status, canAct, busy, onConfirm, onReject, onMarkPaid }: PaymentCardProps) {
  const { t } = useTranslation('payments');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const monthLabel = useMonthLabel();

  const amount = format.currency(payment.amount);
  const reported = payment.reported_at ?? payment.paid_at;
  const detail = [amount];
  if (status === 'pagado') {
    if (payment.paid_at) detail.push(t('card.paidOn', { date: format.shortDate(new Date(payment.paid_at)) }));
  } else if (status === 'por_confirmar') {
    detail.push(t('card.due', { date: format.shortDate(payment.due_date) }));
    if (reported) detail.push(t(canAct ? 'card.reportedOn' : 'card.sentOn', { date: format.shortDate(new Date(reported)) }));
  } else {
    detail.push(t(status === 'atrasado' ? 'card.overdue' : 'card.due', { date: format.shortDate(payment.due_date) }));
    if (canAct) detail.push(t('card.noReport'));
  }

  const badge = <Badge label={tCommon(`payments.status.${status}`)} tone={STATUS_TONE[status]} />;
  const title = (
    <Text variant="body" weight="semibold">
      {monthLabel(payment.billing_month)}
    </Text>
  );
  const subtitle = (
    <Text variant="caption" color={colors.text.secondary}>
      {detail.join(' · ')}
    </Text>
  );

  if (canAct && status === 'por_confirmar') {
    return (
      <View style={[styles.card, styles.toConfirm]}>
        <View style={styles.row}>
          {title}
          {badge}
        </View>
        {subtitle}
        <View style={styles.buttons}>
          <Button label={t('actions.reject')} variant="secondary" disabled={busy} onPress={onReject} style={styles.button} />
          <Button label={t('actions.confirm')} loading={busy} onPress={onConfirm} style={styles.button} />
        </View>
      </View>
    );
  }

  if (canAct && (status === 'pendiente' || status === 'atrasado')) {
    return (
      // Dos filas: el mes con la etiqueta a la derecha, y el detalle con el botón debajo de ella
      <View style={[styles.card, styles.unreported]}>
        <View style={styles.row}>
          {title}
          {status === 'atrasado' ? badge : null}
        </View>
        <View style={styles.row}>
          <View style={styles.text}>{subtitle}</View>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={onMarkPaid}
            style={({ pressed }) => [styles.chip, styles.noShrink, (pressed || busy) && styles.pressed]}
          >
            <Text variant="caption" weight="medium" color={colors.text.onTint}>
              {t('actions.markPaid')}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.card, styles.row]}>
      <View style={styles.text}>
        {title}
        {subtitle}
      </View>
      {badge}
    </View>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    card: {
      gap: 6,
      padding: 14,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    // Por confirmar: borde de advertencia para que destaque en la lista
    toConfirm: { borderWidth: 1, borderColor: colors.semantic.warning.soft, gap: 8 },
    // Pendiente sin aviso: borde discontinuo, como lo disponible en el panel
    unreported: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border.accent },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    text: { flex: 1, gap: 3 },
    buttons: { flexDirection: 'row', gap: 8 },
    button: { flex: 1, minHeight: 40 },
    // Acción dentro de una tarjeta: surface.app + shadows.chip + radii.chip (prop-design-tokens)
    chip: {
      paddingVertical: 7,
      paddingHorizontal: 12,
      borderRadius: radii.chip,
      backgroundColor: colors.surface.app,
      boxShadow: shadows.chip,
    },
    noShrink: { flexShrink: 0 },
    pressed: { opacity: 0.6 },
  });
