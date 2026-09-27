import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useStyles, useTheme, type Theme } from '@/theme';

import { IconCheck } from './icons';
import { Text } from './Text';

type CheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Texto o contenido (ej. un <Trans> con enlaces) */
  label: ReactNode;
  /** Mensaje de error ya traducido */
  error?: string;
};

export function Checkbox({ checked, onChange, label, error }: CheckboxProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        onPress={() => onChange(!checked)}
        style={styles.row}
      >
        <View style={[styles.box, checked && styles.checked, !!error && !checked && styles.invalid]}>
          {checked ? <IconCheck size={14} color={colors.text.onBrand} strokeWidth={3} /> : null}
        </View>
        <View style={styles.label}>{label}</View>
      </Pressable>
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
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    box: {
      width: 20,
      height: 20,
      marginTop: 1,
      borderRadius: 5,
      borderWidth: 1.5,
      borderColor: colors.border.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checked: { backgroundColor: colors.brand[500], borderColor: colors.brand[500] },
    invalid: { borderColor: colors.semantic.danger.solid },
    label: { flex: 1 },
  });
