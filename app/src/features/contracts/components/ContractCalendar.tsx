import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { MonthCalendar, Text } from '@/components/ui';
import { today, toISODate } from '@/lib/dates';
import { useFormatters } from '@/lib/format';
import { useStyles, useTheme, type Theme } from '@/theme';

import type { ContractDetail } from '../api';
import { buildCalendarMonth, initialMonth } from '../calendar';
import { DayItems, useKindColors } from './DayItems';

/**
 * Vista de calendario de los eventos del contrato (mockups de gestión): el día
 * de pago marcado, puntos para tickets y eventos, y al tocar un día, lo que pasa en él.
 * Si el día elegido no tiene nada, una pista discreta invita a tocar otro.
 */
export function ContractCalendar({ detail }: { detail: ContractDetail }) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const kindColors = useKindColors();
  const [month, setMonth] = useState(() => initialMonth(detail.contract.start_date, today()));
  const [selected, setSelected] = useState<string | null>(() => toISODate(today()));

  const days = useMemo(() => buildCalendarMonth(detail, month), [detail, month]);

  const highlighted = new Set<string>();
  const markers = new Map<string, string[]>();
  for (const [day, items] of days) {
    if (items.some((item) => item.kind === 'payment')) highlighted.add(day);
    const dots = [...new Set(items.filter((item) => item.kind !== 'payment').map((item) => kindColors[item.kind]))];
    if (dots.length > 0) markers.set(day, dots);
  }

  const selectedItems = selected ? (days.get(selected) ?? []) : [];

  return (
    <View style={styles.container}>
      <MonthCalendar
        month={month}
        onMonthChange={(next) => {
          setMonth(next);
          setSelected(null);
        }}
        selected={selected}
        onSelect={setSelected}
        highlighted={highlighted}
        markers={markers}
      />

      <View style={styles.legend}>
        {/* Hoy: el mismo aro que en el calendario, más discreto */}
        <View style={styles.legendItem}>
          <View style={styles.legendToday} />
          <Text variant="caption" color={colors.text.secondary}>
            {t('detail.calendar.legend.today')}
          </Text>
        </View>
        {(['payment', 'ticket', 'event'] as const).map((kind) => (
          <View key={kind} style={styles.legendItem}>
            {/* El pago se marca con el mismo cuadrado que en el calendario; tickets y eventos, con su punto */}
            <View style={kind === 'payment' ? styles.legendSquare : [styles.legendDot, { backgroundColor: kindColors[kind] }]} />
            <Text variant="caption" color={colors.text.secondary}>
              {t(`detail.calendar.legend.${kind}`)}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.divider}>
        {selected && selectedItems.length > 0 ? (
          <DayItems label={format.dayMonth(selected)} items={selectedItems} />
        ) : (
          <Text variant="caption" color={colors.text.muted} style={styles.hint}>
            {t('detail.calendar.hint')}
          </Text>
        )}
      </View>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 10 },
    legend: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 16, rowGap: 6 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    legendDot: { width: 7, height: 7, borderRadius: 4 },
    legendToday: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: colors.brand[500] },
    legendSquare: {
      width: 10,
      height: 10,
      borderRadius: 3,
      backgroundColor: colors.brand[50],
      borderWidth: 1,
      borderColor: colors.brand[200],
    },
    divider: { paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border.default },
    hint: { textAlign: 'center' },
  });
