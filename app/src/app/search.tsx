import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  Header,
  IconList,
  IconMap,
  IconSparkles,
  Screen,
  SegmentedControl,
  Text,
  type MapBounds,
} from '@/components/ui';
import { AiSearchBar } from '@/features/discovery/components/AiSearchBar';
import { FilterChips } from '@/features/discovery/components/FilterChips';
import { FilterSheet } from '@/features/discovery/components/FilterSheet';
import { SearchList } from '@/features/discovery/components/SearchList';
import { SearchMap } from '@/features/discovery/components/SearchMap';
import { useSearchProperties } from '@/features/discovery/hooks/useSearchProperties';
import { EMPTY_FILTERS, hasActiveFilters, type FilterKey, type SearchView } from '@/features/discovery/search';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

/**
 * Búsqueda del catálogo (mockups prop_busqueda y prop_busqueda_mapa): filtros
 * compartidos y un selector entre lista y mapa. `?view=map` abre en el mapa.
 */
export default function SearchScreen() {
  const params = useLocalSearchParams<{ view?: string }>();
  const { t } = useTranslation('discovery');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [view, setView] = useState<SearchView>(params.view === 'map' ? 'map' : 'list');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [openFilter, setOpenFilter] = useState<FilterKey | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  // null: el mapa todavía no informó qué zona muestra
  const [bounds, setBounds] = useState<MapBounds | null>(null);

  // En la lista no se limita por los bordes del mapa
  const search = useSearchProperties(filters, view === 'map' ? bounds : undefined);

  return (
    <Screen header={<Header title={t('search.title')} fallbackHref="/" />} style={styles.flush}>
      <View style={styles.top}>
        <View style={styles.chips}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ai.toggle')}
            accessibilityState={{ expanded: aiOpen }}
            onPress={() => setAiOpen((open) => !open)}
            style={({ pressed }) => [styles.aiButton, aiOpen && styles.aiButtonActive, pressed && styles.pressed]}
          >
            <IconSparkles size={16} color={aiOpen ? colors.text.onBrand : colors.brand[700]} />
          </Pressable>
          <View style={styles.filterChips}>
            <FilterChips
              filters={filters}
              onOpen={setOpenFilter}
              onClearArea={() => setFilters((current) => ({ ...current, area: null }))}
            />
          </View>
        </View>
        {aiOpen ? <AiSearchBar onResult={setFilters} /> : null}
      </View>

      <View style={styles.bar}>
        <Text variant="bodySmall" color={colors.text.secondary}>
          {t('search.results', { count: search.total })}
        </Text>
        <View style={styles.toggle}>
          <SegmentedControl<SearchView>
            options={[
              { value: 'list', label: t('search.list'), icon: IconList },
              { value: 'map', label: t('search.map'), icon: IconMap },
            ]}
            value={view}
            onChange={setView}
          />
        </View>
      </View>

      {view === 'list' ? (
        <SearchList
          results={search.results}
          isLoading={search.isLoading}
          error={search.error}
          hasFilters={hasActiveFilters(filters)}
          onRetry={search.refetch}
          onClearFilters={() => setFilters(EMPTY_FILTERS)}
        />
      ) : (
        <SearchMap filters={filters} results={search.results} onBoundsChange={setBounds} />
      )}

      <FilterSheet
        filterKey={openFilter}
        filters={filters}
        onApply={(next) => {
          setFilters(next);
          setOpenFilter(null);
        }}
        onClose={() => setOpenFilter(null)}
      />
    </Screen>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    flush: { paddingHorizontal: 0, paddingVertical: 0 },
    top: { gap: 10, paddingHorizontal: spacing.screenX * 1.5, paddingVertical: 10 },
    chips: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    filterChips: { flex: 1 },
    aiButton: {
      width: 34,
      height: 34,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radii.pill,
      backgroundColor: colors.brand[50],
    },
    aiButtonActive: { backgroundColor: colors.brand[500] },
    pressed: { opacity: 0.85 },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      paddingHorizontal: spacing.screenX * 1.5,
      paddingVertical: 6,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
    },
    toggle: { width: 210 },
  });
