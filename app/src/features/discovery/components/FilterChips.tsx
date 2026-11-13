import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { IconChevronDown, IconX, Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { hasActiveFilters, isFilterActive, type FilterKey, type SearchFilters } from '../search';

const KEYS: FilterKey[] = ['zone', 'price', 'type', 'capacity'];

type FilterChipsProps = {
  filters: SearchFilters;
  onOpen: (key: FilterKey) => void;
  /** Quita la zona alrededor de un lugar (búsqueda con IA) */
  onClearArea: () => void;
  /** Quita todos los filtros de una vez (útil tras una búsqueda con IA, que aplica varios) */
  onClearAll: () => void;
};

// Chips de filtro (mockup prop_busqueda): el que tiene un valor elegido va en color de marca
export function FilterChips({ filters, onOpen, onClearArea, onClearAll }: FilterChipsProps) {
  const { t } = useTranslation('discovery');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {/* Primero, para que se vea sin deslizar la fila (QA-18) */}
      {hasActiveFilters(filters) ? (
        <Pressable
          accessibilityRole="button"
          onPress={onClearAll}
          style={({ pressed }) => [styles.chip, styles.clear, pressed && styles.pressed]}
        >
          <IconX size={14} color={colors.brand[700]} />
          <Text variant="bodySmall" weight="medium" color={colors.brand[700]}>
            {t('filters.clearAll')}
          </Text>
        </Pressable>
      ) : null}
      {KEYS.map((key) => {
        const active = isFilterActive(filters, key);
        const color = active ? colors.text.onBrand : colors.brand[700];
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onOpen(key)}
            style={({ pressed }) => [styles.chip, active && styles.active, pressed && styles.pressed]}
          >
            <Text variant="bodySmall" weight="medium" color={color}>
              {t(`filters.${key}.label`)}
            </Text>
            <IconChevronDown size={14} color={color} />
          </Pressable>
        );
      })}
      {filters.area ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('filters.area.remove', { name: filters.area.name })}
          onPress={onClearArea}
          style={({ pressed }) => [styles.chip, styles.active, pressed && styles.pressed]}
        >
          <Text variant="bodySmall" weight="medium" color={colors.text.onBrand}>
            {t('filters.area.label', { name: filters.area.name })}
          </Text>
          <IconX size={14} color={colors.text.onBrand} />
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    row: { gap: 8 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 13,
      paddingVertical: 7,
      borderRadius: radii.pill,
      backgroundColor: colors.brand[50],
    },
    active: { backgroundColor: colors.brand[500] },
    clear: { borderWidth: 1, borderColor: colors.border.accent, backgroundColor: colors.surface.card },
    pressed: { opacity: 0.85 },
  });
