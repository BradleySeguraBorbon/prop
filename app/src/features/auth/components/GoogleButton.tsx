import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { IconBrandGoogle, Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { useGoogleSignIn } from '../hooks/useGoogleSignIn';

type GoogleButtonProps = {
  /** Texto del divisor: "o continúa con" en el login, "o regístrate con" en el registro */
  dividerLabel: string;
  label: string;
  /** onBrand: sobre el fondo de marca de la bienvenida, con el estilo de "Crear cuenta" */
  tone?: 'default' | 'onBrand';
};

// Divisor y botón de Google (mockups 4. Login/prop_login y prop_registro; en la bienvenida, sin mockup)
export function GoogleButton({ dividerLabel, label, tone = 'default' }: GoogleButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { signIn, error, isSigningIn } = useGoogleSignIn();
  const onBrand = tone === 'onBrand';
  const contentColor = onBrand ? colors.text.onBrand : colors.brand[500];

  return (
    <View style={styles.container}>
      <View style={styles.divider}>
        <View style={[styles.line, onBrand && styles.lineOnBrand]} />
        <Text variant="body" color={onBrand ? colors.brand[100] : colors.text.muted}>
          {dividerLabel}
        </Text>
        <View style={[styles.line, onBrand && styles.lineOnBrand]} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isSigningIn, busy: isSigningIn }}
        disabled={isSigningIn}
        onPress={signIn}
        style={({ pressed }) => [styles.button, onBrand && styles.buttonOnBrand, pressed && styles.pressed]}
      >
        {isSigningIn ? (
          <ActivityIndicator color={contentColor} />
        ) : (
          <>
            <IconBrandGoogle size={onBrand ? 20 : 16} color={contentColor} />
            <Text
              variant="bodyLarge"
              weight={onBrand ? 'semibold' : 'medium'}
              color={onBrand ? colors.text.onBrand : undefined}
            >
              {label}
            </Text>
          </>
        )}
      </Pressable>

      {error ? (
        <Text
          variant="body"
          color={onBrand ? colors.text.onBrand : colors.semantic.danger.solid}
          accessibilityRole="alert"
          style={onBrand && styles.centered}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    container: { gap: 16 },
    divider: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    line: {
      flex: 1,
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border.default,
    },
    button: {
      minHeight: 46,
      borderRadius: radii.control,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
      boxShadow: shadows.chip,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    // Igual que el botón onBrandSubtle ("Crear cuenta")
    buttonOnBrand: {
      minHeight: 50,
      borderWidth: 0,
      backgroundColor: colors.overlayOnBrand.medium,
      boxShadow: 'none',
    },
    lineOnBrand: { backgroundColor: colors.overlayOnBrand.strong },
    centered: { textAlign: 'center' },
    pressed: { opacity: 0.85 },
  });
