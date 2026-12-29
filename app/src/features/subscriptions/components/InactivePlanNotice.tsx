import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconLock, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

/**
 * Aviso de propiedad sin plan vigente (ver "Paid access" en docs/app/architecture.md):
 * todo se sigue viendo, pero nadie crea ni edita. Al propietario le pide renovar;
 * al inquilino y al gestor les explica que depende del propietario.
 * La cuenta propietaria solo ve sus propias propiedades, así que el rol basta.
 * Al propietario, tocar el aviso lo lleva a Planes.
 */
export function InactivePlanNotice() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { profile } = useAuth();
  const isOwner = profile?.role === 'propietario';

  return (
    <Pressable
      style={styles.notice}
      accessibilityRole={isOwner ? 'button' : 'alert'}
      disabled={!isOwner}
      onPress={() => router.push('/plans')}
    >
      <IconLock size={18} color={colors.semantic.warning.text} />
      <View style={styles.text}>
        <Text variant="body" weight="semibold" color={colors.semantic.warning.text}>
          {t('inactivePlan.title')}
        </Text>
        <Text variant="bodySmall" color={colors.semantic.warning.text}>
          {isOwner ? t('inactivePlan.owner') : t('inactivePlan.other')}
        </Text>
      </View>
    </Pressable>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    notice: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      padding: 12,
      borderRadius: radii.control,
      borderWidth: 1,
      borderColor: colors.semantic.warning.soft,
      backgroundColor: colors.semantic.warning.bg,
    },
    text: { flex: 1, gap: 3 },
  });
