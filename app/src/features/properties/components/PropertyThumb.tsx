import { StyleSheet, View } from 'react-native';

import { IconHome } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { PropertyImage } from './PropertyImage';

// Miniatura cuadrada de la propiedad; sin foto, un fondo neutro con la casa
export function PropertyThumb({ url, size = 64 }: { url: string | null; size?: number }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const box = { width: size, height: size };

  if (url) {
    return <PropertyImage url={url} thumbnail style={[styles.base, box]} />;
  }
  return (
    <View style={[styles.base, styles.empty, box]}>
      <IconHome size={size * 0.38} color={colors.text.mutedIcon} />
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    base: { borderRadius: radii.thumbnail },
    empty: { backgroundColor: colors.surface.neutralChip, alignItems: 'center', justifyContent: 'center' },
  });
