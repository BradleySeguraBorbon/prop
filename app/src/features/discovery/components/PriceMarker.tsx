import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useStyles, useTheme, radii, type Theme } from '@/theme';

// Burbuja con el precio y su punta (mockup prop_busqueda_mapa). La elegida va en color de marca.
export function PriceMarker({ label, selected }: { label: string; selected: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.container}>
      <View style={[styles.bubble, selected && styles.bubbleSelected]}>
        <Text variant="bodySmall" weight="semibold" color={selected ? colors.text.onBrand : colors.brand[700]}>
          {label}
        </Text>
      </View>
      <View style={[styles.tip, { borderTopColor: selected ? colors.brand[500] : colors.surface.card }]} />
    </View>
  );
}

const TIP = 6;

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    container: { alignItems: 'center' },
    bubble: {
      paddingHorizontal: 11,
      paddingVertical: 5,
      borderRadius: radii.pill,
      borderWidth: 1,
      borderColor: colors.border.accent,
      backgroundColor: colors.surface.card,
      boxShadow: shadows.photoButton,
    },
    bubbleSelected: { borderColor: colors.brand[500], backgroundColor: colors.brand[500] },
    tip: {
      width: 0,
      height: 0,
      marginTop: -1,
      borderLeftWidth: TIP - 1,
      borderRightWidth: TIP - 1,
      borderTopWidth: TIP,
      borderLeftColor: 'transparent',
      borderRightColor: 'transparent',
    },
  });
