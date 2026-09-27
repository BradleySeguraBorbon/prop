import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { fontSizes, fonts, radii, useStyles, useTheme, type Theme } from '@/theme';

import { Text } from './Text';

type TextFieldProps = TextInputProps & {
  label: string;
  /** Mensaje de error ya traducido */
  error?: string;
  /** Texto fijo antes del valor, ej. "+506" */
  prefix?: string;
};

export function TextField({ label, error, prefix, onFocus, onBlur, ...props }: TextFieldProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      <Text variant="bodySmall" weight="medium" color={colors.text.secondary}>
        {label}
      </Text>
      <View style={[styles.field, focused && styles.focused, !!error && styles.invalid]}>
        {prefix ? (
          <Text variant="bodyLarge" color={colors.text.secondary} style={styles.prefix}>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.text.mutedIcon}
          style={styles.input}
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
      </View>
      {error ? (
        <Text variant="bodySmall" color={colors.semantic.danger.solid}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 6 },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 48,
      paddingHorizontal: 14,
      borderRadius: radii.control,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    focused: { borderColor: colors.brand[500] },
    invalid: { borderColor: colors.semantic.danger.solid },
    prefix: { marginRight: 8 },
    input: {
      flex: 1,
      paddingVertical: 12,
      fontFamily: fonts.body.regular,
      fontSize: fontSizes.bodyLarge,
      color: colors.text.primary,
    },
  });
