import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState, Header, IconAlertCircle, IconClock, IconHome, Screen } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { ManagementDetail } from '@/features/properties/components/ManagementDetail';
import { usePropertyDetail } from '@/features/properties/hooks/usePropertyDetail';
import { translateError } from '@/lib/errors';
import { useTheme } from '@/theme';

/**
 * Detalle de propiedad: una ruta, variante según quién mira (ver app/README.md).
 * Dueño y gestores: gestión. Cualquier otro: detalle público (Etapa 8).
 */
export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation('properties');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { data, error, isLoading, refetch } = usePropertyDetail(id);

  const header = <Header title={t('detail.title')} fallbackHref="/properties" />;

  if (data === undefined) {
    return (
      <Screen surface="card" header={header}>
        {isLoading || !error ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('detail.loadError')}
            message={translateError(error)}
            action={{ label: tCommon('actions.retry'), onPress: refetch }}
          />
        )}
      </Screen>
    );
  }

  if (data === null) {
    return (
      <Screen surface="card" header={header}>
        <EmptyState icon={IconHome} title={t('detail.notFound')} />
      </Screen>
    );
  }

  const isOwner = data.property.owner_id === profile?.id;
  // Un gestor solo ve su propia asignación: si está activa, es miembro
  const isManager = data.managers.active.length > 0 && !isOwner;

  if (!isOwner && !isManager) {
    // PROVISIONAL: detalle público, ver Etapa 8 en docs/roadmap-app.md
    return (
      <Screen surface="card" header={header}>
        <EmptyState icon={IconClock} title={tCommon('comingSoon.title')} message={tCommon('comingSoon.message')} />
      </Screen>
    );
  }

  return (
    <Screen surface="card" header={header} edges={['top', 'left', 'right']} style={styles.flush}>
      <ScrollView>
        <ManagementDetail
          property={data.property}
          photos={data.photos}
          contract={data.contract}
          nextPayment={data.nextPayment}
          openTickets={data.openTickets}
          managers={data.managers}
          isOwner={isOwner}
          onChanged={refetch}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  flush: { paddingHorizontal: 0, paddingVertical: 0 },
});
