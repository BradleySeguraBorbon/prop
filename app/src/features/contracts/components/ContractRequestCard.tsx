import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Text } from '@/components/ui';
import { coverPhotoUrl } from '@/features/properties/api';
import { PropertyThumb } from '@/features/properties/components/PropertyThumb';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { TenantRequest } from '../api';

// Aviso compacto de una solicitud recibida: propiedad y quién la envía. Términos y respuesta, en el detalle.
export function ContractRequestCard({ request }: { request: TenantRequest }) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { property, requester } = request;
  const place = [property?.location?.locality, property?.location?.admin_area_2].filter(Boolean).join(', ');

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <PropertyThumb url={property ? coverPhotoUrl(property.photos) : null} size={52} />
        <View style={styles.text}>
          <Text variant="bodyLarge" weight="semibold" numberOfLines={1}>
            {property?.title}
          </Text>
          {request.contract_id ? (
            <Text variant="bodySmall" weight="medium" color={colors.text.link}>
              {t('request.reactivation')}
            </Text>
          ) : null}
          {place ? (
            <Text variant="bodySmall" color={colors.text.secondary} numberOfLines={1}>
              {place}
            </Text>
          ) : null}
          {requester ? (
            <Text variant="bodySmall" color={colors.text.secondary} numberOfLines={1}>
              {t('request.received.from', { name: `${requester.name} ${requester.last_name}` })}
            </Text>
          ) : null}
        </View>
      </View>
      <Button
        label={t('request.view')}
        variant="secondary"
        onPress={() => router.push({ pathname: '/contracts/requests/[id]', params: { id: request.id } })}
        style={styles.button}
      />
    </View>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    card: {
      gap: 12,
      padding: 12,
      borderRadius: radii.card,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.border.accent,
      backgroundColor: colors.surface.card,
      boxShadow: shadows.card,
    },
    top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    text: { flex: 1, gap: 2 },
    button: { minHeight: 42 },
  });
