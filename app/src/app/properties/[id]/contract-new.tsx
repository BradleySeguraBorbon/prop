import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { EmptyState, Header, IconAlertCircle, IconFileText, IconHome, Screen } from '@/components/ui';
import { ContractRequestForm } from '@/features/contracts/components/ContractRequestForm';
import { useContractRequestContext } from '@/features/contracts/hooks/useContractRequestContext';
import { translateError } from '@/lib/errors';
import { useTheme } from '@/theme';

// Nueva solicitud de contrato (sin mockup). Dueño o gestor con permiso `contrato`.
export default function NewContractRequest() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation('contracts');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const { data, error, isLoading, refetch } = useContractRequestContext(id);

  const backHref = { pathname: '/properties/[id]', params: { id } } as const;
  const header = <Header title={t('request.new.title')} fallbackHref={backHref} />;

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
            title={t('request.new.loadError')}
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
        <EmptyState icon={IconHome} title={t('request.new.propertyNotFound')} />
      </Screen>
    );
  }

  // Lo que impide enviar una solicitud, en orden de prioridad
  const blocked = !data.canContract
    ? t('request.new.forbidden')
    : data.hasActiveContract
      ? t('request.new.hasContract')
      : data.hasPendingRequest
        ? t('request.new.hasRequest')
        : !data.isActive
          ? t('request.new.inactivePlan')
          : null;

  if (blocked) {
    return (
      <Screen surface="card" header={header}>
        <EmptyState
          icon={IconFileText}
          title={data.property.title}
          message={blocked}
          action={{ label: tCommon('actions.back'), onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  return (
    <Screen surface="card" scroll header={header}>
      <ContractRequestForm
        propertyId={id}
        monthlyPrice={data.property.monthly_price}
        onSent={() => (router.canGoBack() ? router.back() : router.replace(backHref))}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
