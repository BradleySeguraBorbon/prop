import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { EmptyState, IconAlertCircle, IconHome } from '@/components/ui';
import { translateError } from '@/lib/errors';
import { useTheme } from '@/theme';

import { usePublicProperty } from '../hooks/usePublicProperty';
import { PublicDetail } from './PublicDetail';

// Carga del detalle público: la ruta properties/[id] la muestra a quien no administra la propiedad
export function PublicDetailScreen({ propertyId }: { propertyId: string }) {
  const { t } = useTranslation('properties');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const { data, error, isLoading, refetch } = usePublicProperty(propertyId);

  if (data === undefined) {
    return isLoading || !error ? (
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
    );
  }

  // No publicada (o ya no): para quien no la administra, no existe
  if (data === null) {
    return <EmptyState icon={IconHome} title={t('detail.notFound')} />;
  }

  return <PublicDetail property={data.property} photos={data.photos} ownerEmail={data.ownerEmail} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
