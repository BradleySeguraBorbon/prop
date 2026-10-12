import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState, IconAlertCircle, IconHistory, InfoIndicator, Screen, TitleHeader } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { isReviewPending } from '@/features/reviews/status';
import { translateError } from '@/lib/errors';
import { spacing, useStyles, useTheme, type Theme } from '@/theme';

import { useContractHistory } from '../hooks/useContractHistory';
import { HistoryCard } from './HistoryCard';

type HistoryScreenProps = {
  /** Historial de una propiedad (desde su contrato); sin él, el de todas las del usuario */
  propertyId?: string;
};

/**
 * Historial de contratos finalizados (mockups prop_historial_contratos_propietario / _inquilino).
 * El inquilino ve los suyos; dueño y gestor, los de una propiedad o los de todas las que ven.
 */
export function HistoryScreen({ propertyId }: HistoryScreenProps) {
  const { t } = useTranslation('contracts');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { profile } = useAuth();
  const isTenant = profile?.role === 'inquilino';
  const { data, error, isLoading, refetch } = useContractHistory(isTenant ? profile.id : undefined, propertyId);

  const title = isTenant ? t('history.tenantTitle') : t('history.title');
  const header = <TitleHeader title={title} subtitle={data?.propertyTitle ?? undefined} />;

  if (!data) {
    return (
      <Screen header={header} flush>
        {isLoading || !error ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('history.loadError')}
            message={translateError(error)}
            action={{ label: tCommon('actions.retry'), onPress: refetch }}
          />
        )}
      </Screen>
    );
  }

  const { contracts } = data;

  return (
    <Screen header={header} flush>
      <ScrollView contentContainerStyle={styles.content}>
        {contracts.length === 0 ? (
          <EmptyState icon={IconHistory} title={t('history.empty.title')} message={t('history.empty.message')} />
        ) : (
          <>
            <InfoIndicator color={colors.semantic.success.soft} label={t('history.count', { count: contracts.length })} />
            <View style={styles.list}>
              {contracts.map((contract) => (
                <HistoryCard
                  key={contract.id}
                  contract={contract}
                  isTenant={isTenant}
                  showProperty={!propertyId}
                  pendingReview={isReviewPending(contract, profile?.id)}
                  onPress={() => router.push({ pathname: '/contracts/[id]', params: { id: contract.id } })}
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const createStyles = (_theme: Theme) =>
  StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    content: { gap: 12, paddingHorizontal: spacing.screenX * 1.5, paddingTop: spacing.sectionY * 1.5, paddingBottom: 40 },
    list: { gap: 10 },
  });
