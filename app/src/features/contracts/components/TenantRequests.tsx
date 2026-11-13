import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

import { useTenantRequests } from '../hooks/useTenantRequests';
import { ContractRequestCard } from './ContractRequestCard';

/**
 * Solicitudes de contrato pendientes, en el inicio del inquilino sin contrato.
 * Solo se muestra la más reciente; si hay más, un enlace discreto lleva a
 * Notificaciones (hoy "Próximamente", etapa 24). No ocupa espacio si no hay ninguna.
 */
export function TenantRequests({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const { data } = useTenantRequests(tenantId);

  const [latest, ...others] = data ?? [];
  if (!latest) return null;

  return (
    <View style={styles.section}>
      <Text variant="sectionTitle" weight="semibold">
        {t('request.received.title')}
      </Text>
      <ContractRequestCard request={latest} />
      {others.length > 0 ? (
        <Text
          variant="bodySmall"
          weight="medium"
          color={colors.text.link}
          accessibilityRole="link"
          onPress={() => router.navigate('/notifications')}
          style={styles.more}
        >
          {t('request.received.more', { count: others.length })}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  more: { alignSelf: 'center' },
});
