import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState, IconAlertCircle, IconArrowLeft, IconFileText, Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { translateError } from '@/lib/errors';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

import { useContractDetail } from '../hooks/useContractDetail';
import { useContractLogbook } from '../hooks/useContractLogbook';
import { LogbookLegend } from './LogbookLegend';
import { LogbookTimeline } from './LogbookTimeline';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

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
  const insets = useSafeAreaInsets();
  const format = useFormatters();
  const detail = useContractDetail(contractId);
  const logbook = useContractLogbook(contractId);

  const header = (contract?: { property: { title: string }; start_date: string }) => (
    <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={tCommon('actions.back')} hitSlop={10} onPress={goBack} style={styles.back}>
        <IconArrowLeft size={14} color={colors.text.onTint} />
      </Pressable>
      <View style={styles.titleBlock}>
        <Text variant="h2">{t('logbook.title')}</Text>
        {contract ? (
          <Text variant="caption" color={colors.text.secondary} numberOfLines={1}>
            {t('logbook.subtitle', { property: contract.property.title, date: format.longDate(contract.start_date) })}
          </Text>
        ) : null}
      </View>
    </View>
  );

  if (!detail.data) {
    return (
      <View style={styles.fill}>
        {header()}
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
      </View>
    );
  }

  const { contract } = detail.data;

  return (
    <View style={styles.fill}>
      {header(contract)}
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
    </View>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    fill: { flex: 1, backgroundColor: colors.surface.app },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 32 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: spacing.screenX,
      paddingBottom: 12,
      backgroundColor: colors.surface.app,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border.default,
    },
    back: {
      width: 30,
      height: 30,
      borderRadius: radii.circle,
      backgroundColor: colors.surface.card,
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: shadows.chip,
    },
    titleBlock: { flex: 1, gap: 1 },
    scroll: { padding: spacing.screenX, gap: 14 },
    timeline: { marginTop: 4 },
  });
