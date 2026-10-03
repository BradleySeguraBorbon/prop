import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

import type { LogbookKind } from '../logbook';
import { useLogbookColors } from '../hooks/useLogbookColors';

const ORDER: LogbookKind[] = ['pago', 'ticket', 'contratoEvento'];
// Sin anotación de tipo explícita: i18next necesita el tipo literal de cada clave, no `string`
const LABEL_KEY = {
  pago: 'logbook.legend.payment',
  ticket: 'logbook.legend.ticket',
  contratoEvento: 'logbook.legend.contract',
} as const satisfies Record<LogbookKind, string>;

// Leyenda de los 3 grupos visuales de la Bitácora (mockup prop_bitacora)
export function LogbookLegend() {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const kindColors = useLogbookColors();

  return (
    <View style={styles.row}>
      {ORDER.map((kind) => (
        <View key={kind} style={styles.item}>
          <View style={[styles.dot, { backgroundColor: kindColors[kind] }]} />
          <Text variant="caption" color={colors.text.secondary}>
            {t(LABEL_KEY[kind])}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
