import type { ComponentType, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { PropertyThumb } from './PropertyThumb';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

export type PropertyAction = {
  key: string;
  icon: IconComponent;
  label: string;
  /** Sin destino todavía (pantalla por construir), se muestra sin acción */
  onPress?: () => void;
};

type PropertyListItemProps = {
  title: string;
  photoUrl: string | null;
  /** Estado a la derecha del título */
  badge: ReactNode;
  /** Datos bajo el título (ej. lugar y precio): si no caben en una línea, los siguientes bajan */
  details: string[];
  /** Etiqueta a la derecha del subtítulo (ej. el subrol del gestor) */
  tag?: ReactNode;
  actions?: PropertyAction[];
  /** Borde discontinuo: propiedad disponible, sin inquilino */
  dashed?: boolean;
  onPress?: () => void;
};

// Tarjeta de una propiedad en el panel: miniatura, título, estado y accesos
export function PropertyListItem({ title, photoUrl, badge, details, tag, actions = [], dashed, onPress }: PropertyListItemProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.card, dashed && styles.dashed, pressed && styles.pressed]}
    >
      <PropertyThumb url={photoUrl} />
      <View style={styles.body}>
        {/* El título se lee completo: si no cabe, baja de línea y la etiqueta queda arriba */}
        <View style={styles.titleRow}>
          <Text variant="bodyLarge" weight="semibold" style={styles.shrink}>
            {title}
          </Text>
          {badge}
        </View>
        <View style={styles.row}>
          <View style={styles.details}>
            {details.map((detail, index) => (
              <Text key={index} variant="bodySmall" color={colors.text.secondary}>
                {index > 0 ? `· ${detail}` : detail}
              </Text>
            ))}
          </View>
          {tag}
        </View>
        {actions.length > 0 ? (
          <View style={styles.actions}>
            {actions.map(({ key, icon: Icon, label, onPress: onAction }) => (
              <Pressable
                key={key}
                accessibilityRole={onAction ? 'button' : undefined}
                disabled={!onAction}
                onPress={onAction}
                style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
              >
                <Icon size={15} color={colors.text.onTint} />
                <Text variant="caption" color={colors.text.onTint}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      gap: 12,
      padding: 12,
      borderRadius: radii.card,
      backgroundColor: colors.surface.card,
      boxShadow: shadows.card,
    },
    dashed: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border.accent },
    body: { flex: 1, gap: 4 },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
    shrink: { flexShrink: 1 },
    details: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', columnGap: 4 },
    actions: { flexDirection: 'row', gap: 8, marginTop: 6 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: radii.chip,
      backgroundColor: colors.surface.app,
      boxShadow: shadows.chip,
    },
    pressed: { opacity: 0.8 },
  });
