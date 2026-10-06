import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { IconFlag, Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

/**
 * Aviso de contrato finalizado en Pagos: las cuotas que quedaron (el mes en curso y las
 * anteriores) todavía se avisan y se cierran, pero ya no se generan cuotas nuevas.
 */
export function EndedContractNotice() {
  const { t } = useTranslation('payments');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.notice} accessibilityRole="alert">
      <IconFlag size={18} color={colors.semantic.info.text} />
      <View style={styles.text}>
        <Text variant="body" weight="semibold" color={colors.semantic.info.text}>
          {t('ended.title')}
        </Text>
        <Text variant="bodySmall" color={colors.semantic.info.text}>
          {t('ended.message')}
        </Text>
      </View>
    </View>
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
      borderColor: colors.semantic.info.soft,
      backgroundColor: colors.semantic.info.bg,
    },
    text: { flex: 1, gap: 3 },
  });
