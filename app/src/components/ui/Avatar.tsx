import { Image } from 'expo-image';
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
  /**
   * Foto de perfil; sin ella, las iniciales. Solo en avatares medianos o grandes (inicio,
   * perfil, paneles): en los muy pequeños, como el responsable de un ticket, van las
   * iniciales, porque una foto a ese tamaño no se distingue.
   */
  photoUrl?: string | null;
};

// Foto de perfil en círculo o, si no hay, círculo de marca con las iniciales
export function Avatar({ name, lastName, size = 44, tone = 'brand', photoUrl }: AvatarProps) {
  const { colors } = useTheme();
  const initials = `${name.trim().charAt(0)}${lastName?.trim().charAt(0) ?? ''}`.toUpperCase();
  const palette = {
    brand: { bg: colors.brand[500], text: colors.text.onBrand },
    tint: { bg: colors.brand[50], text: colors.text.onTint },
    muted: { bg: colors.surface.neutralChip, text: colors.text.muted },
    onBrand: { bg: colors.overlayOnBrand.strong, text: colors.text.onBrand },
  }[tone];

  if (photoUrl) {
    return (
      <Image
        source={photoUrl}
        style={[styles.circle, { width: size, height: size, backgroundColor: palette.bg }]}
        contentFit="cover"
        transition={150}
        accessibilityElementsHidden
      />
    );
  }

  return (
    <View style={[styles.circle, { width: size, height: size, backgroundColor: palette.bg }]} accessibilityElementsHidden>
      {/*
        Letra proporcional al círculo (como en los mockups, ~0.42 del diámetro): con un tamaño
        fijo, en círculos chicos el texto no cabe y Android lo pega a la izquierda.
        Sin escalado por accesibilidad, que lo sacaría del círculo.
      */}
      <Text
        weight="semibold"
        color={palette.text}
        numberOfLines={1}
        allowFontScaling={false}
        style={[styles.initials, { fontSize: Math.round(size * 0.42) }]}
      >
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: radii.circle, alignItems: 'center', justifyContent: 'center' },
  initials: { textAlign: 'center', includeFontPadding: false },
});
