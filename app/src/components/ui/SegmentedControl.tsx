import type { ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { Text } from './Text';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

type Option<T extends string> = { value: T; label: string; icon?: IconComponent };

type SegmentedControlProps<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Versión más baja y con texto chico, para alternar vistas dentro de una tarjeta */
  compact?: boolean;
};

// Selector en forma de píldora (ej. rol en el registro)
export function SegmentedControl<T extends string>({ options, value, onChange, compact = false }: SegmentedControlProps<T>) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.track} accessibilityRole="radiogroup">
      {options.map(({ value: optionValue, label, icon: Icon }) => {
        const selected = optionValue === value;
        return (
          <Pressable
            key={optionValue}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(optionValue)}
            style={[styles.segment, compact && styles.compactSegment, selected && styles.selected]}
          >
            {Icon ? <Icon size={compact ? 14 : 18} color={selected ? colors.brand[500] : colors.text.muted} /> : null}
            <Text
              variant={compact ? 'caption' : 'body'}
              weight={selected ? 'semibold' : 'medium'}
              color={selected ? colors.text.primary : colors.text.muted}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    track: {
      flexDirection: 'row',
      padding: 3,
      gap: 2,
      borderRadius: radii.pill,
      backgroundColor: colors.surface.neutralChip,
    },
    segment: {
      flex: 1,
      flexDirection: 'row',
      gap: 6,
      minHeight: 42,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radii.pill,
    },
    // Sin flex: cada opción mide lo que su texto, para que el selector no ocupe todo el ancho
    compactSegment: { flex: 0, minHeight: 28, gap: 4, paddingHorizontal: 10 },
    selected: { backgroundColor: colors.surface.card, boxShadow: shadows.chip },
  });
