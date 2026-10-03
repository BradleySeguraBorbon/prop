import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { useTheme } from '@/theme';

import type { CalendarItem, CalendarItemKind } from '../calendar';

/** Color de cada tipo, el mismo de la leyenda del calendario (mockups de gestión) */
export function useKindColors(): Record<CalendarItemKind, string> {
  const { colors } = useTheme();
  return { payment: colors.brand[500], ticket: colors.semantic.warning.dot, event: colors.semantic.success.dot };
}

/** Texto de un elemento del día, en el idioma activo */
function useItemText() {
  const { t } = useTranslation('contracts');
  const { t: tCommon } = useTranslation();
  const format = useFormatters();

  return (item: CalendarItem) => {
    switch (item.kind) {
      case 'payment':
        return (
          t('detail.calendar.payment', { amount: format.currency(item.amount) }) +
          (item.status ? ` · ${tCommon(`payments.status.${item.status}`)}` : '')
        );
      case 'ticket':
        return t(item.scheduled ? 'detail.calendar.ticketScheduled' : 'detail.calendar.ticketReported', { title: item.title });
      case 'event':
        return item.title;
    }
  };
}

/** Lo que pasa un día: la fecha y cada elemento con el punto de su tipo. Se usa en el calendario y en la agenda */
export function DayItems({ label, items }: { label: string; items: CalendarItem[] }) {
  const { colors } = useTheme();
  const kindColors = useKindColors();
  const itemText = useItemText();

  return (
    <View style={styles.day}>
      <Text variant="bodySmall" weight="semibold">
        {label}
      </Text>
      {items.map((item) => (
        <View key={item.key} style={styles.item}>
          <View style={[styles.dot, { backgroundColor: kindColors[item.kind] }]} />
          <View style={styles.flex}>
            <Text variant="bodySmall" color={colors.text.secondary}>
              {itemText(item)}
            </Text>
            {item.kind === 'event' && item.description ? (
              <Text variant="caption" color={colors.text.muted}>
                {item.description}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  day: { gap: 6 },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 4, marginTop: 6 },
  flex: { flex: 1 },
});
