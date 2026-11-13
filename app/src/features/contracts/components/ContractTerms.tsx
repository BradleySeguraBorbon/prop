import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

export type ContractTermsData = {
  monthly_amount: number;
  payment_day: number;
  start_date: string;
  end_date: string | null;
};

/**
 * "Datos del contrato" (mockups de gestión de contrato): tarjeta blanca con
 * inicio, fin, monto y día de pago en dos columnas. También muestra los
 * términos propuestos en una solicitud.
 */
export function ContractTerms({ terms }: { terms: ContractTermsData }) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();

  const items = [
    { key: 'start', label: t('request.fields.start'), value: format.mediumDate(terms.start_date) },
    { key: 'end', label: t('request.fields.end'), value: terms.end_date ? format.mediumDate(terms.end_date) : t('request.fields.noEndDate') },
    { key: 'amount', label: t('request.fields.monthlyAmount'), value: format.currency(terms.monthly_amount) },
    { key: 'day', label: t('request.fields.paymentDay'), value: t('request.fields.paymentDayValue', { day: terms.payment_day }) },
  ];

  return (
    <View style={styles.card}>
      {items.map((item) => (
        <View key={item.key} style={styles.item}>
          <Text variant="caption" color={colors.text.secondary}>
            {item.label}
          </Text>
          <Text variant="body" weight="medium">
            {item.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      rowGap: 12,
      padding: 14,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    item: { width: '50%', gap: 2 },
  });
