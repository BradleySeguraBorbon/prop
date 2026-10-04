import { Pressable, StyleSheet, View } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { Text } from './Text';

type FilterPillsProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/**
 * Filtros de una lista en píldoras (token de filtro interactivo): la activa en
 * colors.brand[500] y las demás en surface.neutralChip. No confundir con un
 * indicador informativo, que va sin fondo (ver infoIndicator en prop-design-tokens).
 */
export function FilterPills<T extends string>({ options, value, onChange }: FilterPillsProps<T>) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.row} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.pill, selected && styles.selected]}
          >
            <Text variant="caption" weight="medium" color={selected ? colors.text.onBrand : colors.text.secondary}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    pill: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: radii.pill, backgroundColor: colors.surface.neutralChip },
    selected: { backgroundColor: colors.brand[500] },
  });
