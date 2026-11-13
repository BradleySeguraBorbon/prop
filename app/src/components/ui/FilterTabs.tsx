import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { Text } from './Text';

type FilterTabsProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  style?: ViewStyle;
};

// Filtros de una lista en una barra blanca flotante (ej. Todas · Ocupadas · Disponibles)
export function FilterTabs<T extends string>({ options, value, onChange, style }: FilterTabsProps<T>) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={[styles.bar, style]} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.tab, selected && styles.selected]}
          >
            <Text
              variant="bodySmall"
              weight={selected ? 'medium' : 'regular'}
              color={selected ? colors.text.onBrand : colors.text.secondary}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      gap: 4,
      padding: 6,
      borderRadius: radii.card,
      backgroundColor: colors.surface.card,
      boxShadow: shadows.floatingBar,
    },
    tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radii.thumbnail },
    selected: { backgroundColor: colors.brand[500] },
  });
