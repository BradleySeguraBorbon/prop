import { StyleSheet, View } from 'react-native';

import { radii, useTheme } from '@/theme';

import { Text } from './Text';

export type BadgeTone = 'success' | 'warning' | 'info' | 'neutral';

type BadgeProps = {
  label: string;
  tone: BadgeTone;
  /** Punto de color antes del texto (estados); sin punto para etiquetas como el subrol */
  dot?: boolean;
};

// Píldora de estado: "Al día", "1 ticket", "Disponible", "Pendiente"
export function Badge({ label, tone, dot = true }: BadgeProps) {
  const { colors } = useTheme();

  const palette = {
    success: colors.semantic.success,
    warning: colors.semantic.warning,
    info: colors.semantic.info,
    neutral: { bg: colors.surface.neutralChip, text: colors.text.secondary, dot: colors.text.muted },
  }[tone];

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: palette.dot }]} /> : null}
      <Text variant="micro" weight="medium" color={palette.text} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: radii.pill,
    flexShrink: 0,
  },
  dot: { width: 6, height: 6, borderRadius: radii.circle },
});
