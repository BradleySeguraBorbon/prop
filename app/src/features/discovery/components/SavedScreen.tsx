import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { EmptyState, FilterTabs, IconAlertCircle, IconHeart, IconHeartFilled, Screen, Text } from '@/components/ui';
import { translateError } from '@/lib/errors';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

import { useSavedList } from '../hooks/useSavedList';
import { useSavedProperties } from '../saved';
import type { PropertyType } from '../search';
import { SearchResultCard } from './SearchResultCard';

type TypeFilter = PropertyType | 'all';

// Guardados del inquilino (mockup prop_lista_favoritos)
export function SavedScreen() {
  const { t } = useTranslation('discovery');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { data, error, isLoading, refetch } = useSavedList();
  const saved = useSavedProperties();
  const [filter, setFilter] = useState<TypeFilter>('all');

  // Lo que se quita con el corazón desaparece al instante, sin volver a consultar
  const items = (data ?? []).filter((item) => !saved.ready || saved.isSaved(item.id));
  const visible = filter === 'all' ? items : items.filter((item) => item.type === filter);

  let content;
  if (!data) {
    content =
      isLoading || !error ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand[500]} />
        </View>
      ) : (
        <EmptyState
          icon={IconAlertCircle}
          title={t('saved.loadError')}
          message={translateError(error)}
          action={{ label: tCommon('actions.retry'), onPress: refetch }}
        />
      );
  } else if (items.length === 0) {
    content = (
      <EmptyState
        icon={IconHeart}
        title={t('saved.empty.title')}
        message={t('saved.empty.message')}
        action={{ label: t('saved.empty.action'), onPress: () => router.push('/search') }}
      />
    );
  } else {
    content = (
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <SearchResultCard result={item} variant="saved" />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text variant="body" color={colors.text.secondary} style={styles.noMatch}>
            {t('saved.noMatch')}
          </Text>
        }
      />
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']} style={styles.flush}>
      <View style={styles.header}>
        <View style={styles.fill}>
          <Text variant="h1">{t('saved.title')}</Text>
          <Text variant="bodySmall" color={colors.text.secondary}>
            {t('saved.count', { count: items.length })}
          </Text>
        </View>
        <View style={styles.badge}>
          <IconHeartFilled size={18} color={colors.brand[500]} />
        </View>
      </View>
      {items.length > 0 ? (
        <View style={styles.tabs}>
          <FilterTabs<TypeFilter>
            options={[
              { value: 'all', label: t('saved.filters.all') },
              { value: 'casa', label: t('saved.filters.casa') },
              { value: 'cuarto', label: t('saved.filters.cuarto') },
              { value: 'apartamento', label: t('saved.filters.apartamento') },
            ]}
            value={filter}
            onChange={setFilter}
          />
        </View>
      ) : null}
      {content}
    </Screen>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    flush: { paddingHorizontal: 0, paddingVertical: 0 },
    fill: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: spacing.screenX * 1.5,
      paddingTop: 16,
      paddingBottom: 10,
    },
    badge: {
      width: 40,
      height: 40,
      borderRadius: radii.control,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.brand[50],
    },
    tabs: { paddingHorizontal: spacing.screenX * 1.5, paddingBottom: 4 },
    list: { gap: 10, paddingHorizontal: spacing.screenX * 1.5, paddingTop: 10, paddingBottom: 24 },
    noMatch: { textAlign: 'center', paddingTop: 24 },
  });
