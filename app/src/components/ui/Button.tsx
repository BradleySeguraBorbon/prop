import { ActivityIndicator, Pressable, StyleSheet, type PressableProps, type ViewStyle } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { Text } from './Text';

/**
 * primary / secondary / text: sobre fondos claros.
 * danger: acción destructiva secundaria (ej. quitar acceso).
 * onBrand / onBrandSubtle: sobre fondo sólido de marca (ej. bienvenida).
 */
type Variant = 'primary' | 'secondary' | 'danger' | 'text' | 'onBrand' | 'onBrandSubtle';

type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  variant?: Variant;
  loading?: boolean;
  style?: ViewStyle;
};

export function Button({ label, variant = 'primary', loading = false, disabled, style, ...props }: ButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const isDisabled = disabled || loading;

  const textColor = {
    primary: colors.text.onBrand,
    secondary: colors.text.link,
    danger: colors.priority.high.text,
    text: colors.text.link,
    onBrand: colors.brand[700],
    onBrandSubtle: colors.text.onBrand,
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text variant="bodyLarge" weight="semibold" color={textColor}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    base: {
      minHeight: 50,
      borderRadius: radii.control,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    primary: { backgroundColor: colors.brand[500], boxShadow: shadows.chip },
    secondary: { backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.border.default },
    danger: { backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.accent.warmCoral },
    text: { minHeight: 36, backgroundColor: 'transparent' },
    onBrand: { backgroundColor: colors.surface.card },
    onBrandSubtle: { backgroundColor: colors.overlayOnBrand.medium },
    pressed: { opacity: 0.85 },
    disabled: { opacity: 0.5 },
  });
