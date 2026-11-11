import type { ComponentType, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { IconChevronRight, Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

/** Tarjeta blanca que agrupa filas (menú del perfil, secciones de Ajustes) */
export function MenuGroup({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.group}>
      {title ? (
        <Text variant="caption" weight="semibold" color={colors.text.secondary} style={styles.groupTitle}>
          {title}
        </Text>
      ) : null}
      <View style={styles.card}>{children}</View>
    </View>
  );
}

type MenuRowProps = {
  icon: IconComponent;
  label: string;
  /** Valor actual a la derecha, ej. "Español" */
  value?: string;
  /** Sin ella, la fila no navega (destino de otra etapa) */
  onPress?: () => void;
  /** Acción destructiva o de salida, ej. Cerrar sesión: sin chevron y en otro color */
  danger?: boolean;
  /** Acción en curso (ej. cerrando sesión): muestra un indicador y no se puede volver a tocar */
  loading?: boolean;
};

/** Fila de menú con ícono, texto, valor opcional y chevron (mockups prop_perfil y prop_ajustes) */
export function MenuRow({ icon: Icon, label, value, onPress, danger = false, loading = false }: MenuRowProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const color = danger ? colors.priority.high.text : colors.text.primary;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress || loading}
      accessibilityState={{ busy: loading }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Icon size={18} color={danger ? color : colors.text.onTint} />
      <Text variant="body" weight="medium" color={color} style={styles.label}>
        {label}
      </Text>
      {value ? (
        <Text variant="bodySmall" color={colors.text.secondary}>
          {value}
        </Text>
      ) : null}
      {loading ? <ActivityIndicator size="small" color={color} /> : danger ? null : <IconChevronRight size={15} color={colors.text.mutedIcon} />}
    </Pressable>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    group: { gap: 8 },
    groupTitle: { textTransform: 'uppercase', letterSpacing: 0.5, paddingHorizontal: 4 },
    card: {
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 13,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border.default,
    },
    label: { flex: 1 },
    pressed: { backgroundColor: colors.surface.app },
  });
