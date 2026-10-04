import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

/**
 * Indicador informativo (token infoIndicator): punto de color y texto, sin fondo
 * ni borde, para que no se confunda con un filtro. Ej. "6 pagados".
 */
export function InfoIndicator({ color, label }: { color: string; label: string }) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text variant="caption" color={colors.text.secondary}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
