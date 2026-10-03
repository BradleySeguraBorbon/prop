import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { EmptyState, Header, IconAlertCircle, IconFileText, Screen } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { ContractRequestDetail } from '@/features/contracts/components/ContractRequestDetail';
import { useContractRequest } from '@/features/contracts/hooks/useContractRequest';
import { translateError } from '@/lib/errors';
import { useTheme } from '@/theme';

// Detalle de solicitud de contrato (sin mockup). Inquilino y quien tiene `contrato` en la propiedad.
export default function ContractRequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const { t } = useTranslation('contracts');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const { data, error, isLoading, refetch } = useContractRequest(id, profile?.id ?? '');

  const header = <Header title={t('request.detail.title')} fallbackHref="/" />;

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
            title={t('request.detail.loadError')}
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
        <EmptyState icon={IconFileText} title={t('request.detail.notFound')} />
      </Screen>
    );
  }

  return (
    <Screen surface="card" scroll header={header}>
      <ContractRequestDetail detail={data} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
