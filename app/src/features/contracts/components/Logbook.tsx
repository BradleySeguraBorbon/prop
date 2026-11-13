import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState, IconAlertCircle, IconFileText, Screen, TitleHeader } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { translateError } from '@/lib/errors';
import { spacing, useStyles, useTheme, type Theme } from '@/theme';

import { useContractDetail } from '../hooks/useContractDetail';
import { useContractLogbook } from '../hooks/useContractLogbook';
import { LogbookLegend } from './LogbookLegend';
import { LogbookTimeline } from './LogbookTimeline';

/**
 * Bitácora (mockup prop_bitacora): línea de tiempo de solo lectura con TODOS
 * los event_type del contrato. Encabezado propio (no el `Header` compartido,
 * que es de título centrado sin subtítulo) siguiendo el estilo del mockup.
 */
export function Logbook({ contractId }: { contractId: string }) {
  const { t } = useTranslation('contracts');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const detail = useContractDetail(contractId);
  const logbook = useContractLogbook(contractId);

  const header = (contract?: { property: { title: string }; start_date: string }) => (
    <TitleHeader
      title={t('logbook.title')}
      subtitle={
        contract ? t('logbook.subtitle', { property: contract.property.title, date: format.longDate(contract.start_date) }) : undefined
      }
    />
  );

  if (!detail.data) {
    return (
      <Screen header={header()} flush>
        {detail.data === null ? (
          <EmptyState icon={IconFileText} title={t('detail.notFound')} />
        ) : detail.isLoading || !detail.error ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('detail.loadError')}
            message={translateError(detail.error)}
            action={{ label: tCommon('actions.retry'), onPress: detail.refetch }}
          />
        )}
      </Screen>
    );
  }

  const { contract } = detail.data;

  return (
    <Screen header={header(contract)} flush>
      <ScrollView contentContainerStyle={styles.scroll}>
        <LogbookLegend />
        <View style={styles.timeline}>
          {!logbook.data ? (
            logbook.isLoading || !logbook.error ? (
              <View style={styles.center}>
                <ActivityIndicator color={colors.brand[500]} />
              </View>
            ) : (
              <EmptyState
                icon={IconAlertCircle}
                title={t('logbook.loadError')}
                message={translateError(logbook.error)}
                action={{ label: tCommon('actions.retry'), onPress: logbook.refetch }}
              />
            )
          ) : (
            <LogbookTimeline events={logbook.data} />
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const createStyles = (_theme: Theme) =>
  StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 32 },
    scroll: { padding: spacing.screenX, gap: 14 },
    timeline: { marginTop: 4 },
  });
