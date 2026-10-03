import { StyleSheet, View } from 'react-native';

import { radii, useTheme } from '@/theme';

import { Text } from './Text';

type AvatarProps = {
  name: string;
  lastName?: string | null;
  size?: number;
  /**
   * brand: sólido de marca; tint: fondo claro de marca (listas); muted: neutro (ej. invitación pendiente);
   * onBrand: translúcido sobre la banda de marca (ej. Gestión de contrato)
   */
  tone?: 'brand' | 'tint' | 'muted' | 'onBrand';
};

// Círculo de marca con las iniciales (mientras no haya foto de perfil)
export function Avatar({ name, lastName, size = 44, tone = 'brand' }: AvatarProps) {
  const { colors } = useTheme();
  const initials = `${name.trim().charAt(0)}${lastName?.trim().charAt(0) ?? ''}`.toUpperCase();
  const palette = {
    brand: { bg: colors.brand[500], text: colors.text.onBrand },
    tint: { bg: colors.brand[50], text: colors.text.onTint },
    muted: { bg: colors.surface.neutralChip, text: colors.text.muted },
    onBrand: { bg: colors.overlayOnBrand.strong, text: colors.text.onBrand },
  }[tone];

  return (
    <View style={[styles.circle, { width: size, height: size, backgroundColor: palette.bg }]} accessibilityElementsHidden>
      <Text variant={size < 40 ? 'bodySmall' : 'bodyLarge'} weight="semibold" color={palette.text}>
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: radii.circle, alignItems: 'center', justifyContent: 'center' },
});
