import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconCalendar, Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { Ticket } from '../api';
import { AssigneeInline, CategoryChip, PriorityPill, StatusBadge } from './TicketChips';

type TicketCardProps = {
  ticket: Ticket;
  /** El inquilino ve "Aún sin asignar" en lugar de "Sin responsable" */
  isTenant: boolean;
  onPress: () => void;
};

/**
 * Un ticket en la lista (mockups prop_tickets_*): número y prioridad, título,
 * descripción, categoría y estado; abajo, el responsable y la fecha comprometida,
 * la de resolución o las fotos del reporte. Al tocarla se abre su detalle.
 */
export function TicketCard({ ticket, isTenant, onPress }: TicketCardProps) {
  const { t } = useTranslation('tickets');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();

  const resolved = ticket.status === 'resuelto';

  // Derecha del pie: resolución, fecha comprometida o fotos del reporte
  let footerDetail: React.ReactNode = null;
  if (resolved && ticket.resolved_at) {
    footerDetail = (
      <Text variant="micro" color={colors.text.muted}>
        {t('card.resolvedOn', { date: format.shortDate(new Date(ticket.resolved_at)) })}
      </Text>
    );
  } else if (ticket.scheduled_for) {
    footerDetail = (
      <View style={styles.date}>
        <IconCalendar size={12} color={colors.text.onTint} />
        <Text variant="micro" color={colors.text.onTint}>
          {format.shortDate(ticket.scheduled_for)}
        </Text>
      </View>
    );
  } else if (ticket.photoCount > 0) {
    footerDetail = (
      <Text variant="micro" color={colors.text.muted}>
        {t('card.photos', { count: ticket.photoCount })}
      </Text>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, resolved && styles.resolved, pressed && styles.pressed]}
    >
      <View style={styles.row}>
        <Text variant="micro" color={colors.text.muted}>
          {t('card.number', { number: ticket.number })}
        </Text>
        <PriorityPill priority={ticket.priority} />
      </View>

      <View style={styles.text}>
        <Text variant="body" weight="semibold" numberOfLines={2}>
          {ticket.title}
        </Text>
        {ticket.description ? (
          <Text variant="caption" color={colors.text.secondary} numberOfLines={2}>
            {ticket.description}
          </Text>
        ) : null}
      </View>

      <View style={styles.row}>
        <CategoryChip category={ticket.category} />
        <StatusBadge status={ticket.status} />
      </View>

      <View style={[styles.row, styles.footer]}>
        <AssigneeInline assignee={ticket.assignee} assigneeId={ticket.assignee_id} isTenant={isTenant} />
        {footerDetail}
      </View>
    </Pressable>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    card: {
      gap: 8,
      padding: 14,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    resolved: { opacity: 0.75 },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    text: { gap: 4 },
    footer: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border.default,
      paddingTop: 8,
    },
    date: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    pressed: { opacity: 0.85 },
  });
