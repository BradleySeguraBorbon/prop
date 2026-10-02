import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { EmptyState, Header, IconAlertCircle, IconFileText, Screen } from '@/components/ui';
import { ContractRequestForm } from '@/features/contracts/components/ContractRequestForm';
import { useContractDetail } from '@/features/contracts/hooks/useContractDetail';
import { termsToForm } from '@/features/contracts/schemas';
import { translateError } from '@/lib/errors';
import { useTheme } from '@/theme';

// Reactivar contrato (sin mockup): envía una solicitud al mismo inquilino, que debe aceptarla. Permiso `contrato`.
export default function ReactivateContract() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation('contracts');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const { data, error, isLoading, refetch } = useContractDetail(id);

  const header = <Header title={t('reactivate.title')} fallbackHref={{ pathname: '/contracts/[id]', params: { id } }} />;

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

  const contract = data?.contract;
  // Lo que impide reactivar, en orden de prioridad
  const blocked = !data
    ? t('detail.notFound')
    : !data.canContract
      ? t('request.new.forbidden')
      : contract?.status === 'activo'
        ? t('reactivate.notEnded')
        : !data.isActive
          ? t('request.new.inactivePlan')
          : null;

  if (blocked || !contract || !contract.tenant) {
    return (
      <Screen surface="card" header={header}>
        <EmptyState
          icon={IconFileText}
          title={contract?.property.title ?? t('detail.notFound')}
          message={blocked ?? undefined}
          action={{ label: tCommon('actions.back'), onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  return (
    <Screen surface="card" scroll header={header}>
      <ContractRequestForm
        propertyId={contract.property.id}
        monthlyPrice={contract.monthly_amount}
        reactivation={{
          contractId: contract.id,
          tenant: { id: contract.tenant_id, ...contract.tenant },
          terms: termsToForm(contract),
        }}
        onSent={() => router.back()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
