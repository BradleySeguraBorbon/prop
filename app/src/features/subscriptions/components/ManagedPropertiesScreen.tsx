import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { Button, EmptyState, Header, IconAlertCircle, IconHome, InfoIndicator, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { PropertyThumb } from '@/features/properties/components/PropertyThumb';
import { translateError } from '@/lib/errors';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

import { useManagedProperties } from '../hooks/useManagedProperties';
import { backToPlans } from '../navigation';

/**
 * Selección de propiedades del plan (sin mockup; sigue el estilo del panel de propiedades).
 * Marca y desmarca `is_managed` hasta el límite del plan; la base valida el límite.
 */
export function ManagedPropertiesScreen() {
  const { t } = useTranslation('subscriptions');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { profile } = useAuth();
  const { properties, subscription, managedCount, pendingId, error, toggle, hasData, isLoading, loadError, refetch } =
    useManagedProperties(profile?.id ?? '');

  const header = <Header title={t('managed.title')} fallbackHref="/plans" />;

  if (!hasData) {
    return (
      <Screen header={header}>
        {isLoading || !loadError ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('managed.loadError')}
            message={translateError(loadError)}
            action={{ label: tCommon('actions.retry'), onPress: refetch }}
          />
        )}
      </Screen>
    );
  }

  const limit = subscription?.units ?? 0;
  const isFull = managedCount >= limit;

  return (
    <Screen header={header} flush>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="bodySmall" color={colors.text.secondary}>
          {t('managed.intro')}
        </Text>

        {subscription ? (
          <InfoIndicator
            color={isFull ? colors.semantic.warning.soft : colors.semantic.success.soft}
            label={t('managed.count', { used: managedCount, limit })}
          />
        ) : (
          <View style={styles.notice}>
            <Text variant="bodySmall" weight="medium" color={colors.semantic.warning.text}>
              {t('managed.noPlan')}
            </Text>
            <Button label={t('managed.seePlans')} variant="secondary" onPress={() => backToPlans()} />
          </View>
        )}

        {subscription && isFull ? (
          <Text variant="caption" color={colors.semantic.warning.text}>
            {t('managed.limitReached')}
          </Text>
        ) : null}

        {error ? (
          <Text variant="bodySmall" color={colors.priority.high.text} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}

        {properties.length === 0 ? (
          <EmptyState icon={IconHome} title={t('managed.empty.title')} message={t('managed.empty.message')} />
        ) : (
          <View style={styles.list}>
            {properties.map((property) => {
              const place = [property.location?.locality, property.location?.admin_area_2].filter(Boolean).join(', ');
              // Sin plan o con el cupo lleno solo se puede desmarcar
              const disabled = pendingId === property.id || (!property.is_managed && (!subscription || isFull));
              return (
                <View key={property.id} style={styles.row}>
                  <PropertyThumb url={property.photoUrl} size={52} />
                  <View style={styles.rowText}>
                    <Text variant="body" weight="semibold" numberOfLines={2}>
                      {property.title}
                    </Text>
                    {place ? (
                      <Text variant="caption" color={colors.text.secondary} numberOfLines={1}>
                        {place}
                      </Text>
                    ) : null}
                  </View>
                  <Switch
                    accessibilityLabel={property.title}
                    value={property.is_managed}
                    disabled={disabled}
                    onValueChange={(value) => toggle(property.id, value)}
                    trackColor={{ true: colors.brand[500], false: colors.surface.neutralChip }}
                    thumbColor={colors.surface.card}
                  />
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    content: { gap: 12, paddingHorizontal: spacing.screenX * 1.5, paddingTop: spacing.sectionY * 1.5, paddingBottom: 40 },
    notice: {
      gap: 10,
      padding: 12,
      borderRadius: radii.control,
      borderWidth: 1,
      borderColor: colors.semantic.warning.soft,
      backgroundColor: colors.semantic.warning.bg,
    },
    list: { gap: 10 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      borderRadius: radii.card,
      backgroundColor: colors.surface.card,
      boxShadow: shadows.card,
    },
    rowText: { flex: 1, gap: 2 },
  });
