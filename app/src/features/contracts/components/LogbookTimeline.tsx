import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { useTheme } from '@/theme';

import type { LogbookEvent } from '../api';
import { groupLogbook } from '../logbook';
import { LogbookEntry } from './LogbookEntry';

// Línea de tiempo agrupada por día (mockup prop_bitacora); orden ascendente, ya viene así de `events`
export function LogbookTimeline({ events }: { events: LogbookEvent[] }) {
  const { colors } = useTheme();
  const format = useFormatters();
  const days = useMemo(() => groupLogbook(events), [events]);

  return (
    <View>
      {days.map(({ day, events: dayEvents }) => (
        <View key={day} style={styles.day}>
          <Text variant="caption" color={colors.text.mutedIcon} style={styles.dayLabel}>
            {format.longDate(day)}
          </Text>
          {dayEvents.map((event, index) => (
            <LogbookEntry key={event.id} event={event} isFirst={index === 0} isLast={index === dayEvents.length - 1} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  day: { marginBottom: 4 },
  dayLabel: { textAlign: 'center', marginBottom: 10 },
});
