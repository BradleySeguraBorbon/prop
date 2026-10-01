import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { EmptyState, IconAlertCircle, IconSearch } from '@/components/ui';
import { translateError } from '@/lib/errors';
import { spacing, useTheme } from '@/theme';

import type { SearchResult } from '../api';
import { SearchResultCard } from './SearchResultCard';

type SearchListProps = {
  results: SearchResult[];
  isLoading: boolean;
  error: unknown;
  hasFilters: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
};

// Vista de lista de la búsqueda
export function SearchList({ results, isLoading, error, hasFilters, onRetry, onClearFilters }: SearchListProps) {
  const { t } = useTranslation('discovery');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();

  if (results.length === 0) {
    if (isLoading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      );
    }
    if (error) {
      return (
        <EmptyState
          icon={IconAlertCircle}
          title={t('search.loadError')}
          message={translateError(error)}
          action={{ label: tCommon('actions.retry'), onPress: onRetry }}
        />
      );
    }
    return (
      <EmptyState
        icon={IconSearch}
        title={t('search.empty.title')}
        message={hasFilters ? t('search.empty.withFilters') : t('search.empty.message')}
        action={hasFilters ? { label: t('filters.clearAll'), onPress: onClearFilters } : undefined}
      />
    );
  }

  return (
    <FlatList
      data={results}
      keyExtractor={(result) => result.id}
      renderItem={({ item }) => <SearchResultCard result={item} />}
      contentContainerStyle={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { gap: 10, paddingHorizontal: spacing.screenX * 1.5, paddingTop: 12, paddingBottom: 24 },
});
