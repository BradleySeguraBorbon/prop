import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { fontSizes, fonts, radii, useStyles, useTheme, type Theme } from '@/theme';

import { IconEye, IconEyeOff } from './icons';
import { Text } from './Text';

type TextFieldProps = TextInputProps & {
  label: string;
  /** Mensaje de error ya traducido */
  error?: string;
  /** Texto fijo antes del valor, ej. "+506" */
  prefix?: string;
  /** Sin etiqueta visible (sigue como etiqueta de accesibilidad); el placeholder la reemplaza */
  hideLabel?: boolean;
};

// Con secureTextEntry muestra el botón para ver u ocultar la contraseña.
// Tocar cualquier parte del recuadro enfoca el campo, no solo el texto.
export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  { label, error, prefix, hideLabel = false, secureTextEntry, multiline, style, onFocus, onBlur, ...props },
  ref,
) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const RevealIcon = revealed ? IconEyeOff : IconEye;
  const inputRef = useRef<TextInput>(null);
  useImperativeHandle(ref, () => inputRef.current as TextInput);

  return (
    <View style={styles.container}>
      {hideLabel ? null : (
        <Text variant="caption" weight="medium" color={colors.text.secondary}>
          {label}
        </Text>
      )}
      <Pressable
        accessible={false}
        onPress={() => inputRef.current?.focus()}
        style={[styles.field, multiline && styles.multilineField, focused && styles.focused, !!error && styles.invalid]}
      >
        {prefix ? (
          <Text variant="body" color={colors.text.muted} style={styles.prefix}>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          placeholderTextColor={colors.text.mutedIcon}
          secureTextEntry={secureTextEntry && !revealed}
          multiline={multiline}
          style={[styles.input, style]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...props}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(revealed ? 'actions.hidePassword' : 'actions.showPassword')}
            hitSlop={10}
            onPress={() => setRevealed((value) => !value)}
          >
            <RevealIcon size={20} color={colors.text.muted} />
          </Pressable>
        ) : null}
      </Pressable>
      {error ? (
        <Text variant="bodySmall" color={colors.semantic.danger.solid}>
          {error}
        </Text>
      ) : null}
    </View>
  );
});

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 6 },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 44,
      paddingHorizontal: 12,
      borderRadius: radii.control,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    // El texto de varias líneas empieza arriba, no centrado
    multilineField: { alignItems: 'flex-start' },
    focused: { borderColor: colors.brand[500] },
    invalid: { borderColor: colors.semantic.danger.solid },
    prefix: { marginRight: 8 },
    input: {
      flex: 1,
      paddingVertical: 11,
      fontFamily: fonts.body.regular,
      fontSize: fontSizes.body,
      color: colors.text.primary,
    },
  });
