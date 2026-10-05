import type { ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { Text } from './Text';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

type ChipSelectProps<T extends string> = {
  label: string;
  /** Ícono opcional antes del texto (ej. categoría de ticket) */
  options: { value: T; label: string; icon?: IconComponent }[];
  value: T;
  onChange: (value: T) => void;
};

// Selección única en píldoras (ej. tipo de propiedad)
export function ChipSelect<T extends string>({ label, options, value, onChange }: ChipSelectProps<T>) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.container}>
      <Text variant="bodySmall" weight="medium" color={colors.text.secondary}>
        {label}
      </Text>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((option) => {
          const selected = option.value === value;
          const color = selected ? colors.text.onBrand : colors.text.secondary;
          const Icon = option.icon;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              style={[styles.chip, selected && styles.selected]}
            >
              {Icon ? <Icon size={15} color={color} /> : null}
              <Text variant="body" weight="medium" color={color}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 8 },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 9,
      paddingHorizontal: 18,
      borderRadius: radii.pill,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    selected: { backgroundColor: colors.brand[500], borderColor: colors.brand[500] },
  });
