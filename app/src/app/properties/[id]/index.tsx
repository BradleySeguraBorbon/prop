import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState, Header, IconAlertCircle, IconHome, Screen } from '@/components/ui';
import { PublicDetailScreen } from '@/features/discovery/components/PublicDetailScreen';
import { ManagementDetail } from '@/features/properties/components/ManagementDetail';
import { usePropertyDetail } from '@/features/properties/hooks/usePropertyDetail';
import { translateError } from '@/lib/errors';
import { useTheme } from '@/theme';

/**
 * Detalle de propiedad: una ruta, variante según quién mira (ver docs/app/screens.md).
 * Dueño y gestores: gestión. Cualquier otro: detalle público, solo de propiedades publicadas.
 */
export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation('properties');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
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

  // Miembro: quien administra la propiedad o un gestor activo (un gestor solo ve su propia asignación)
  const isMember = data.canManage || data.managers.active.length > 0;

  if (!isMember) {
    return (
      <Screen surface="card" header={header} edges={['top', 'left', 'right']} style={styles.flush}>
        <PublicDetailScreen propertyId={id} />
      </Screen>
    );
  }

  // Gestión: Screen respeta también el borde inferior, para que el final del scroll no quede bajo la barra del sistema
  return (
    <Screen surface="card" header={header} flush>
      <ScrollView>
        <ManagementDetail
          property={data.property}
          photos={data.photos}
          contract={data.contract}
          pendingRequest={data.pendingRequest}
          nextPayment={data.nextPayment}
          openTickets={data.openTickets}
          managers={data.managers}
          canManage={data.canManage}
          canContract={data.canContract}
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
