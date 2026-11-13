import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

export type ActivityTone = 'alert' | 'warning' | 'success' | 'info';

export type ActivityEntry = {
  key: string;
  title: string;
  subtitle?: string;
  tone: ActivityTone;
};

type ActivityListProps = {
  title: string;
  entries: ActivityEntry[];
  /** Texto cuando no hay elementos */
  emptyText: string;
};

// Lista con línea de color a la izquierda: "Pendientes" y "Actividad reciente"
export function ActivityList({ title, entries, emptyText }: ActivityListProps) {
  const { colors } = useTheme();

  const toneColor: Record<ActivityTone, string> = {
    alert: colors.accent.warmCoral,
    warning: colors.semantic.warning.soft,
    success: colors.semantic.success.soft,
    info: colors.semantic.info.soft,
  };

  return (
    <View style={styles.section}>
      <Text variant="sectionTitle" weight="semibold">
        {title}
      </Text>
      {entries.length === 0 ? (
        <Text variant="body" color={colors.text.secondary}>
          {emptyText}
        </Text>
      ) : (
        entries.map((entry) => (
          <View key={entry.key} style={[styles.entry, { borderLeftColor: toneColor[entry.tone] }]}>
            <Text variant="body">{entry.title}</Text>
            {entry.subtitle ? (
              <Text variant="caption" color={colors.text.secondary}>
                {entry.subtitle}
              </Text>
            ) : null}
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  entry: { borderLeftWidth: 2, paddingLeft: 12, gap: 2 },
});
