import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { IconMinus, IconPlus } from './icons';
import { Text } from './Text';

type StepperProps = {
  label: string;
  value: number;
  /** Texto del valor ya traducido, ej. "3 personas" */
  valueLabel: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

// Número con botones de menos y más (ej. capacidad)
export function Stepper({ label, value, valueLabel, min, max, onChange }: StepperProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.container}>
      <Text variant="bodySmall" weight="medium" color={colors.text.secondary}>
        {label}
      </Text>
      <View
        style={styles.field}
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value, text: valueLabel }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'increment') onChange(Math.min(max, value + 1));
          if (nativeEvent.actionName === 'decrement') onChange(Math.max(min, value - 1));
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('actions.decrease')}
          disabled={value <= min}
          hitSlop={8}
          onPress={() => onChange(value - 1)}
          style={value <= min && styles.disabled}
        >
          <IconMinus size={20} color={colors.brand[500]} />
        </Pressable>
        <Text variant="bodyLarge" weight="medium" numberOfLines={1}>
          {valueLabel}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('actions.increase')}
          disabled={value >= max}
          hitSlop={8}
          onPress={() => onChange(value + 1)}
          style={value >= max && styles.disabled}
        >
          <IconPlus size={20} color={colors.brand[500]} />
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 6 },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 48,
      paddingHorizontal: 14,
      borderRadius: radii.control,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    disabled: { opacity: 0.35 },
  });
