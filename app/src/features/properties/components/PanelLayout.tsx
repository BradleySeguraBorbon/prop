import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { EmptyState, IconAlertCircle, IconBell, Screen, Text } from '@/components/ui';
import { useUnreadCount } from '@/features/notifications/hooks/useUnreadCount';
import { translateError } from '@/lib/errors';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

export type PanelStat = { key: string; value: string; label: string };

type PanelLayoutProps = {
  eyebrow: string;
  title: string;
  stats: PanelStat[];
  /** Barra de filtros; flota sobre el borde inferior del encabezado */
  filters: ReactNode;
  isLoading: boolean;
  /** Error de la primera carga; si ya hay datos, se siguen mostrando */
  error: unknown;
  hasData: boolean;
  onRetry: () => void;
  /** Botón flotante de la acción principal */
  fab?: ReactNode;
  children: ReactNode;
};

// Panel de propiedades: encabezado de marca con métricas, filtros flotantes y la lista
export function PanelLayout({ eyebrow, title, stats, filters, isLoading, error, hasData, onRetry, fab, children }: PanelLayoutProps) {
  const { t } = useTranslation();
  const { t: tProperties } = useTranslation('properties');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const unread = useUnreadCount();

  if (!hasData) {
    return (
      <Screen edges={TAB_EDGES} style={styles.center}>
        {isLoading || !error ? (
          <ActivityIndicator color={colors.brand[500]} />
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={tProperties('panel.loadError')}
            message={translateError(error)}
            action={{ label: t('actions.retry'), onPress: onRetry }}
          />
        )}
      </Screen>
    );
  }

  return (
    // La banda pasa detrás de la barra de estado; la barra de pestañas cubre el borde inferior
    <Screen bleedTop flush edges={TAB_EDGES}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
          <View style={styles.heroTop}>
            <View style={styles.heroText}>
              <Text variant="body" color={colors.brand[100]}>
                {eyebrow}
              </Text>
              <Text variant="h1" color={colors.text.onBrand} accessibilityRole="header">
                {title}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('tabs.notifications')}
              onPress={() => router.navigate('/notifications')}
              style={styles.bell}
            >
              <IconBell size={22} color={colors.text.onBrand} />
              {unread > 0 ? (
                <View style={styles.bellBadge}>
                  <Text variant="micro" weight="semibold" color={colors.text.onBrand}>
                    {unread > 9 ? '9+' : unread}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          </View>
          <View style={styles.stats}>
            {stats.map((stat) => (
              <View key={stat.key} style={styles.stat}>
                <Text variant="h2" color={colors.text.onBrand} numberOfLines={1} adjustsFontSizeToFit>
                  {stat.value}
                </Text>
                <Text variant="caption" color={colors.brand[50]} numberOfLines={1}>
                  {stat.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.filters}>{filters}</View>

        <View style={styles.list}>{children}</View>
      </ScrollView>
      {fab}
    </Screen>
  );
}

const TAB_EDGES: Edge[] = ['top', 'left', 'right'];

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    center: { alignItems: 'center', justifyContent: 'center' },
    // Espacio al final para que el botón flotante no tape la última tarjeta
    scroll: { paddingBottom: 110 },
    hero: {
      backgroundColor: colors.brand[500],
      paddingHorizontal: spacing.screenX * 1.5,
      paddingBottom: 44,
      borderBottomLeftRadius: 22,
      borderBottomRightRadius: 22,
      gap: 18,
    },
    heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    heroText: { flex: 1, gap: 2 },
    bell: {
      width: 42,
      height: 42,
      borderRadius: radii.circle,
      backgroundColor: colors.overlayOnBrand.strong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bellBadge: {
      position: 'absolute',
      top: -2,
      right: -2,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: radii.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.semantic.danger.solid,
    },
    stats: { flexDirection: 'row', gap: 10 },
    stat: {
      flex: 1,
      alignItems: 'center',
      gap: 2,
      paddingVertical: 12,
      paddingHorizontal: 6,
      borderRadius: radii.thumbnail,
      backgroundColor: colors.overlayOnBrand.subtle,
    },
    filters: { marginTop: -26, marginHorizontal: spacing.screenX * 1.5 },
    list: { paddingHorizontal: spacing.screenX * 1.5, paddingTop: 20, gap: 12 },
  });
