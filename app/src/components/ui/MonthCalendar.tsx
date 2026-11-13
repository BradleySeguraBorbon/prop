import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { toISODate } from '@/lib/dates';
import { useFormatters } from '@/lib/format';
import { useStyles, useTheme, type Theme } from '@/theme';

import { IconChevronLeft, IconChevronRight } from './icons';
import { Text } from './Text';

type MonthCalendarProps = {
  /** Cualquier día del mes visible */
  month: Date;
  onMonthChange: (month: Date) => void;
  /** Día elegido, "YYYY-MM-DD" */
  selected: string | null;
  onSelect: (day: string) => void;
  /** Días marcados con un cuadrado de fondo claro (ej. el día de pago); otra forma que la selección */
  highlighted?: Set<string>;
  /** Colores de los puntos bajo cada día, por "YYYY-MM-DD" */
  markers?: Map<string, string[]>;
};

/**
 * Calendario de un mes, de lunes a domingo. Cada señal tiene su propia forma:
 * - elegido: círculo sólido de marca (hoy y elegido: además un halo claro alrededor);
 * - hoy: aro de marca con el número en negrita;
 * - resaltado (ej. día de pago): cuadrado redondeado de fondo claro;
 * - puntos de colores debajo (ej. tickets y eventos).
 */
export function MonthCalendar({ month, onMonthChange, selected, onSelect, highlighted, markers }: MonthCalendarProps) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const year = month.getFullYear();
  const index = month.getMonth();

  const weekdays = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow' });
    // El 1 de enero de 2024 fue lunes: de ahí salen los nombres, de lunes a domingo
    return Array.from({ length: 7 }, (_, day) => formatter.format(new Date(2024, 0, 1 + day)));
  }, [i18n.language]);

  // Últimos días del mes anterior hasta el lunes (getDay: domingo = 0), en gris, y luego los del mes
  const leading = (new Date(year, index, 1).getDay() + 6) % 7;
  const previousLast = new Date(year, index, 0).getDate();
  const previous = Array.from({ length: leading }, (_, day) => previousLast - leading + day + 1);
  const todayISO = toISODate(new Date());
  const days = Array.from({ length: new Date(year, index + 1, 0).getDate() }, (_, day) =>
    toISODate(new Date(year, index, day + 1)),
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('calendar.previous')}
          hitSlop={10}
          onPress={() => onMonthChange(new Date(year, index - 1, 1))}
        >
          <IconChevronLeft size={20} color={colors.text.secondary} />
        </Pressable>
        <Text variant="body" weight="semibold" style={styles.title}>
          {format.month(`${year}-${String(index + 1).padStart(2, '0')}`)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('calendar.next')}
          hitSlop={10}
          onPress={() => onMonthChange(new Date(year, index + 1, 1))}
        >
          <IconChevronRight size={20} color={colors.text.secondary} />
        </Pressable>
      </View>

      <View style={styles.grid}>
        {weekdays.map((weekday, position) => (
          <View key={`w${position}`} style={styles.cell}>
            <Text variant="caption" color={colors.text.muted}>
              {weekday}
            </Text>
          </View>
        ))}
        {previous.map((day) => (
          <View key={`p${day}`} style={styles.cell}>
            <View style={styles.slot}>
              <Text variant="bodySmall" color={colors.text.mutedIcon}>
                {day}
              </Text>
            </View>
          </View>
        ))}
        {days.map((day) => {
          const isHighlighted = highlighted?.has(day) ?? false;
          const isSelected = day === selected;
          const isToday = day === todayISO;
          const dots = markers?.get(day) ?? [];
          const textColor = isSelected
            ? colors.text.onBrand
            : isToday
              ? colors.brand[600]
              : isHighlighted
                ? colors.text.onTint
                : colors.text.primary;
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={format.mediumDate(day)}
              onPress={() => onSelect(day)}
              style={styles.cell}
            >
              <View style={[styles.slot, isHighlighted && styles.highlighted]}>
                {/*
                  La key cambia con la selección: la vista se vuelve a crear en vez de actualizarse.
                  En Android, un fondo agregado a una vista ya montada no respetaba el radio y
                  se veía cuadrado; al montarse con el fondo puesto, sale redonda.
                */}
                <View
                  key={isSelected ? 'selected' : 'idle'}
                  style={[
                    styles.day,
                    isToday && styles.today,
                    isSelected && styles.selected,
                    isSelected && isToday && styles.selectedToday,
                  ]}
                >
                  <Text
                    variant="bodySmall"
                    weight={isToday || isHighlighted || isSelected ? 'semibold' : 'regular'}
                    color={textColor}
                  >
                    {Number(day.slice(8))}
                  </Text>
                </View>
              </View>
              <View style={styles.dots}>
                {dots.slice(0, 3).map((color, dot) => (
                  <View key={dot} style={[styles.dot, { backgroundColor: color }]} />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// Cuadrado del día resaltado y, dentro, el círculo de hoy o del elegido
const SLOT = 34;
const DAY = 30;

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 8 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { flex: 1, textAlign: 'center', textTransform: 'capitalize' },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 2 },
    slot: { width: SLOT, height: SLOT, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    highlighted: { backgroundColor: colors.brand[50], borderWidth: 1, borderColor: colors.brand[200] },
    day: {
      width: DAY,
      height: DAY,
      borderRadius: DAY / 2,
      borderWidth: 1.5,
      borderColor: 'transparent', // el mismo grosor en todos los estados, para que el número no se mueva
      alignItems: 'center',
      justifyContent: 'center',
    },
    today: { borderColor: colors.brand[500] },
    selected: { backgroundColor: colors.brand[500], borderColor: colors.brand[500] },
    // Hoy y elegido a la vez: el círculo sólido con un halo claro
    selectedToday: { borderWidth: 2, borderColor: colors.brand[200] },
    dots: { flexDirection: 'row', gap: 2, height: 5, marginTop: 1 },
    dot: { width: 4, height: 4, borderRadius: 2 },
  });
