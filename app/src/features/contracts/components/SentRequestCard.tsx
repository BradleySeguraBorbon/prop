import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Avatar, Badge, Button, Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

type SentRequest = {
  id: string;
  created_at: string;
  tenant: { name: string; last_name: string; profile_photo: string | null } | null;
};

// Solicitud pendiente en el detalle de gestión: a quién y cuándo. Términos y acciones, en su detalle.
export function SentRequestCard({ request }: { request: SentRequest }) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        {request.tenant ? <Avatar name={request.tenant.name} lastName={request.tenant.last_name} photoUrl={request.tenant.profile_photo} tone="muted" size={42} /> : null}
        <View style={styles.flex}>
          <Text variant="bodyLarge" weight="medium">
            {request.tenant ? `${request.tenant.name} ${request.tenant.last_name}` : ''}
          </Text>
          <Text variant="bodySmall" color={colors.text.secondary}>
            {t('request.sent.sentOn', { date: format.mediumDate(new Date(request.created_at)) })}
          </Text>
        </View>
        <Badge label={t('request.status.pendiente')} tone="warning" dot={false} />
      </View>
      <Button
        label={t('request.view')}
        variant="secondary"
        onPress={() => router.push({ pathname: '/contracts/requests/[id]', params: { id: request.id } })}
      />
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    card: {
      gap: 12,
      padding: 14,
      borderRadius: radii.card,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.border.accent,
      backgroundColor: colors.surface.card,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    flex: { flex: 1 },
  });
