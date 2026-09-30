import type { ComponentType } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

type FabProps = {
  icon: IconComponent;
  /** Lectores de pantalla: el botón solo muestra el ícono */
  accessibilityLabel: string;
  onPress: () => void;
};

// Botón flotante de la acción principal, abajo a la derecha (ej. publicar, invitar)
export function Fab({ icon: Icon, accessibilityLabel, onPress }: FabProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
    >
      <Icon size={28} color={colors.text.onBrand} />
    </Pressable>
  );
}

const SIZE = 60;

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    fab: {
      position: 'absolute',
      right: 20,
      bottom: 20,
      width: SIZE,
      height: SIZE,
      borderRadius: radii.container,
      backgroundColor: colors.brand[500],
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: shadows.fab,
    },
    pressed: { opacity: 0.85 },
  });
