import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { Text } from './Text';

type FilterPillsProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /**
   * Margen horizontal del contenedor. La fila lo ocupa para que las píldoras que no
   * caben se desplacen hasta el borde de la pantalla, en lugar de cortarse en el margen.
   */
  inset?: number;
};

/**
 * Filtros de una lista en píldoras (token de filtro interactivo): la activa en
 * colors.brand[500] y las demás en surface.neutralChip. No confundir con un
 * indicador informativo, que va sin fondo (ver infoIndicator en prop-design-tokens).
 * Van en una sola línea: las que no caben se ven deslizando hacia la izquierda.
 */
export function FilterPills<T extends string>({ options, value, onChange, inset = 0 }: FilterPillsProps<T>) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      style={{ marginHorizontal: -inset }}
      contentContainerStyle={[styles.row, { paddingHorizontal: inset }]}
    >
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
            <Text variant="caption" weight="medium" color={selected ? colors.text.onBrand : colors.text.secondary} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: 8 },
    pill: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: radii.pill, backgroundColor: colors.surface.neutralChip },
    selected: { backgroundColor: colors.brand[500] },
  });
