import { StyleSheet, Switch, View } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { Text } from './Text';

type SwitchRowProps = {
  label: string;
  /** Explicación bajo el texto */
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

// Interruptor dentro de una tarjeta (ej. "Publicada y visible", "Recibe los tickets nuevos")
export function SwitchRow({ label, description, value, onChange, disabled }: SwitchRowProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={[styles.row, disabled && styles.disabled]}>
      <View style={styles.text}>
        <Text variant="bodyLarge" weight="medium">
          {label}
        </Text>
        {description ? (
          <Text variant="bodySmall" color={colors.text.muted}>
            {description}
          </Text>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: colors.brand[500], false: colors.surface.neutralChip }}
        thumbColor={colors.surface.card}
      />
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 52,
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: radii.control,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    text: { flex: 1, gap: 2 },
    disabled: { opacity: 0.5 },
  });
