import { ActivityIndicator, Pressable, StyleSheet, type PressableProps, type ViewStyle } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'text';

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
  const textColor = variant === 'primary' ? colors.text.onBrand : colors.text.link;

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
      minHeight: 48,
      borderRadius: radii.control,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    primary: { backgroundColor: colors.brand[500], boxShadow: shadows.chip },
    secondary: { backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.border.default },
    text: { minHeight: 36, backgroundColor: 'transparent' },
    pressed: { opacity: 0.85 },
    disabled: { opacity: 0.5 },
  });
