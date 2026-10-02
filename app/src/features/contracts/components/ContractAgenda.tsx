import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { IconChevronRight, Sheet, Text } from '@/components/ui';
import { today, toISODate } from '@/lib/dates';
import { useFormatters } from '@/lib/format';
import { useStyles, useTheme, type Theme } from '@/theme';

import type { ContractDetail } from '../api';
import { buildAgenda, type AgendaDay } from '../calendar';
import { DayItems } from './DayItems';

/** Días que se ven en la tarjeta; el resto, en la hoja de "Ver todos" */
const PREVIEW = 5;
/** Días que agrega la hoja cada vez que llega al final */
const PAGE = 10;

/**
 * Vista "Próximos" de los eventos del contrato: los días con algo desde hoy,
 * con el mismo formato que la lista del día en el calendario.
 * La tarjeta muestra solo los primeros, sin scroll propio, para no atrapar el
 * scroll de la pantalla. La lista completa va en una hoja, que tiene el suyo.
 */
export function ContractAgenda({ detail }: { detail: ContractDetail }) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const label = useDayLabel();
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(PAGE);

  const agenda = useMemo(() => buildAgenda(detail, today()), [detail]);

  if (agenda.length === 0) {
    return (
      <Text variant="caption" color={colors.text.muted} style={styles.empty}>
        {t('detail.calendar.agendaEmpty')}
      </Text>
    );
  }

  return (
    <View style={styles.list}>
      {agenda.slice(0, PREVIEW).map(({ day, items }, index) => (
        <View key={day} style={index > 0 && styles.separated}>
          <DayItems label={label(day)} items={items} />
        </View>
      ))}

      {agenda.length > PREVIEW ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setOpen(true)}
          style={({ pressed }) => [styles.seeAll, pressed && styles.pressed]}
        >
          <Text variant="bodySmall" weight="medium" color={colors.text.link}>
            {t('detail.calendar.seeAll')}
          </Text>
          <IconChevronRight size={14} color={colors.text.link} />
        </Pressable>
      ) : null}

      <Sheet visible={open} title={t('detail.calendar.upcomingTitle')} onClose={() => setOpen(false)}>
        <FlatList<AgendaDay>
          data={agenda.slice(0, count)}
          keyExtractor={(entry) => entry.day}
          renderItem={({ item, index }) => (
            <View style={index > 0 && styles.separated}>
              <DayItems label={label(item.day)} items={item.items} />
            </View>
          )}
          contentContainerStyle={styles.sheetList}
          onEndReached={() => setCount((value) => Math.min(value + PAGE, agenda.length))}
          onEndReachedThreshold={0.5}
        />
      </Sheet>
    </View>
  );
}

/** "Hoy", "12 de septiembre" o, si es de otro año, "12 de septiembre de 2027" */
function useDayLabel() {
  const { t } = useTranslation('contracts');
  const format = useFormatters();
  const todayISO = toISODate(today());
  const thisYear = todayISO.slice(0, 4);

  return (day: string) =>
    day === todayISO
      ? t('detail.calendar.legend.today')
      : day.slice(0, 4) === thisYear
        ? format.dayMonth(day)
        : format.longDate(day);
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    list: { gap: 10 },
    separated: { paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border.default },
    empty: { textAlign: 'center', paddingVertical: 12 },
    seeAll: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      paddingTop: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border.default,
    },
    pressed: { opacity: 0.7 },
    sheetList: { gap: 10, paddingBottom: 8 },
  });
