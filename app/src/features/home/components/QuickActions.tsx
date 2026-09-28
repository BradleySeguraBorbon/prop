import type { ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

export type QuickAction = {
  key: string;
  icon: IconComponent;
  label: string;
  /** Contador sobre el ícono; 0 no se muestra */
  badge?: number;
  /** 'alert' pinta el contador en rojo (ej. tickets abiertos del inquilino) */
  badgeTone?: 'brand' | 'alert';
  /** Acceso secundario en tono neutro (ej. Buscar del inquilino con contrato) */
  neutral?: boolean;
  /** Sin destino todavía (pantalla por construir), se muestra sin acción */
  onPress?: () => void;
};

// Fila de 4 accesos rápidos bajo la tarjeta de marca
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.row}>
      {actions.map(({ key, icon: Icon, label, badge = 0, badgeTone = 'brand', neutral, onPress }) => (
        <Pressable
          key={key}
          accessibilityRole={onPress ? 'button' : undefined}
          accessibilityLabel={badge > 0 ? `${label}, ${badge}` : label}
          disabled={!onPress}
          onPress={onPress}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <View style={[styles.tile, neutral && styles.neutralTile]}>
            <Icon size={24} color={neutral ? colors.text.secondary : colors.text.onTint} />
            {badge > 0 ? (
              <View style={[styles.badge, badgeTone === 'alert' && styles.alertBadge]}>
                <Text variant="micro" weight="semibold" color={colors.text.onBrand}>
                  {badge > 9 ? '9+' : badge}
                </Text>
              </View>
            ) : null}
          </View>
          <Text variant="caption" color={colors.text.secondary} numberOfLines={1} style={styles.label}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const TILE = 57;
const BADGE = 20;

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: 10 },
    item: { flex: 1, alignItems: 'center', gap: 6 },
    tile: {
      width: TILE,
      height: TILE,
      borderRadius: radii.control,
      backgroundColor: colors.brand[50],
      alignItems: 'center',
      justifyContent: 'center',
    },
    neutralTile: { backgroundColor: colors.surface.neutralChip },
    badge: {
      position: 'absolute',
      top: -4,
      right: -4,
      minWidth: BADGE,
      height: BADGE,
      paddingHorizontal: 4,
      borderRadius: radii.pill,
      backgroundColor: colors.brand[500],
      alignItems: 'center',
      justifyContent: 'center',
    },
    alertBadge: { backgroundColor: colors.semantic.danger.solid },
    label: { textAlign: 'center' },
    pressed: { opacity: 0.7 },
  });
