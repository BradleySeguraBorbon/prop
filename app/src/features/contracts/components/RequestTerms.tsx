import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

export type RequestTermsData = {
  monthly_amount: number;
  payment_day: number;
  start_date: string;
  end_date: string | null;
};

// Términos propuestos en una solicitud: monto, día de pago, inicio y fin
export function RequestTerms({ terms }: { terms: RequestTermsData }) {
  const { t } = useTranslation('contracts');
  const styles = useStyles(createStyles);
  const format = useFormatters();

  const items = [
    { key: 'amount', label: t('request.fields.monthlyAmount'), value: format.currency(terms.monthly_amount) },
    { key: 'day', label: t('request.fields.paymentDay'), value: t('request.fields.paymentDayValue', { day: terms.payment_day }) },
    { key: 'start', label: t('request.fields.startDate'), value: format.mediumDate(terms.start_date) },
    {
      key: 'end',
      label: t('request.fields.endDate'),
      value: terms.end_date ? format.mediumDate(terms.end_date) : t('request.fields.noEndDate'),
    },
  ];

  return (
    <View style={styles.grid}>
      {items.map((item) => (
        <Term key={item.key} label={item.label} value={item.value} />
      ))}
    </View>
  );
}

function Term({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.box}>
      <Text variant="caption" color={colors.text.secondary}>
        {label}
      </Text>
      <Text variant="body" weight="medium">
        {value}
      </Text>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    box: { flexBasis: '47%', flexGrow: 1, gap: 2, padding: 10, borderRadius: radii.thumbnail, backgroundColor: colors.brand[50] },
  });
