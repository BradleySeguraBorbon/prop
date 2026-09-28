import type { ComponentType, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconArrowRight, Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

// Tarjeta de marca de cada inicio: métricas, estado del alquiler o búsqueda
export function HeroCard({ children }: { children: ReactNode }) {
  const styles = useStyles(createStyles);
  return <View style={styles.card}>{children}</View>;
}

// Métrica sobre la tarjeta de marca (ej. "4 Propiedades")
export function HeroStat({ value, label }: { value: number; label: string }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.stat}>
      <Text variant="h2" color={colors.text.onBrand}>
        {value}
      </Text>
      <Text variant="caption" color={colors.brand[50]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

type HeroLinkProps = {
  icon: IconComponent;
  label: string;
  /** Sin destino todavía (pantalla por construir), se muestra sin acción */
  onPress?: () => void;
};

// Acceso principal en blanco dentro de la tarjeta (ej. "Publicar propiedad")
export function HeroLink({ icon: Icon, label, onPress }: HeroLinkProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Icon size={22} color={colors.brand[500]} />
      <Text variant="bodyLarge" weight="medium" style={styles.linkLabel}>
        {label}
      </Text>
      <IconArrowRight size={20} color={colors.text.mutedIcon} />
    </Pressable>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    card: { backgroundColor: colors.brand[500], borderRadius: radii.card, padding: 20, gap: 14 },
    stat: {
      flex: 1,
      alignItems: 'center',
      gap: 2,
      paddingVertical: 12,
      paddingHorizontal: 4,
      borderRadius: radii.thumbnail,
      backgroundColor: colors.overlayOnBrand.subtle,
    },
    link: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 15,
      paddingHorizontal: 18,
      borderRadius: radii.control,
      backgroundColor: colors.surface.card,
    },
    linkLabel: { flex: 1 },
    pressed: { opacity: 0.85 },
  });
