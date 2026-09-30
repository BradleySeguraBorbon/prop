import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState, Fab, Header, IconAlertCircle, IconUserPlus, Screen, Text } from '@/components/ui';
import type { Assignment } from '@/features/managers/api';
import { EditManagerSheet } from '@/features/managers/components/EditManagerSheet';
import { InviteManagerSheet } from '@/features/managers/components/InviteManagerSheet';
import { ManagerCard } from '@/features/managers/components/ManagerCard';
import { useManagers } from '@/features/managers/hooks/useManagers';
import { translateError } from '@/lib/errors';
import { radii, spacing, useTheme } from '@/theme';

// Administrar gestores (mockup prop_gestores_propiedad). Solo el dueño.
export default function PropertyManagers() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation('managers');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const { data, error, isLoading, refetch } = useManagers(id);
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);

  const header = <Header title={t('title')} fallbackHref={{ pathname: '/properties/[id]', params: { id } }} />;

  if (!data) {
    return (
      <Screen header={header}>
        {isLoading || !error ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('loadError')}
            message={translateError(error)}
            action={{ label: tCommon('actions.retry'), onPress: refetch }}
          />
        )}
      </Screen>
    );
  }

  const place = data.property.location?.locality ?? data.property.location?.admin_area_2;

  return (
    <Screen header={header} edges={['top', 'left', 'right', 'bottom']} style={styles.flush}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.summary}>
          <Text variant="body" color={colors.text.secondary}>
            {place ? `${data.property.title}, ${place}` : data.property.title}
          </Text>
          {/* Indicadores informativos: punto de color sin fondo (tokens infoIndicator) */}
          <View style={styles.indicators}>
            <View style={styles.indicator}>
              <View style={[styles.dot, { backgroundColor: colors.semantic.success.dot }]} />
              <Text variant="caption" color={colors.text.secondary}>
                {t('counts.active', { count: data.counts.active })}
              </Text>
            </View>
            <View style={styles.indicator}>
              <View style={[styles.dot, { backgroundColor: colors.semantic.warning.dot }]} />
              <Text variant="caption" color={colors.text.secondary}>
                {t('counts.pending', { count: data.counts.pending })}
              </Text>
            </View>
          </View>
        </View>

        {!data.isActive ? (
          <View style={[styles.notice, { backgroundColor: colors.semantic.warning.bg }]}>
            <Text variant="body" color={colors.semantic.warning.text}>
              {tCommon('errors.propertyInactive')}
            </Text>
          </View>
        ) : null}

        {data.visible.length === 0 ? (
          <EmptyState icon={IconUserPlus} title={t('empty.title')} message={t('empty.message')} />
        ) : (
          data.visible.map((assignment) => (
            <ManagerCard key={assignment.id} assignment={assignment} onEdit={() => setEditing(assignment)} />
          ))
        )}
      </ScrollView>

      {/* Invitar requiere plan activo: sin él, el botón explica por qué no se puede */}
      <Fab
        icon={IconUserPlus}
        accessibilityLabel={t('invite.title')}
        onPress={() =>
          data.isActive ? setInviting(true) : Alert.alert(t('invite.title'), t('invite.inactivePlan'))
        }
      />

      <InviteManagerSheet
        visible={inviting}
        propertyId={id}
        assignments={data.assignments}
        onClose={() => setInviting(false)}
        onInvited={refetch}
      />
      <EditManagerSheet
        propertyId={id}
        assignment={editing}
        canEdit={data.isActive}
        onClose={() => setEditing(null)}
        onChanged={refetch}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  flush: { paddingHorizontal: 0, paddingVertical: 0 },
  // Espacio al final para que el botón flotante no tape la última tarjeta
  content: { paddingHorizontal: spacing.screenX * 1.5, paddingTop: 16, paddingBottom: 110, gap: 12 },
  summary: { gap: 8 },
  indicators: { flexDirection: 'row', gap: 16 },
  indicator: { flexDirection: 'row', alignItems: 'center', gap: spacing.gapSm },
  dot: { width: 6, height: 6, borderRadius: radii.circle },
  notice: { padding: 12, borderRadius: radii.control },
});
