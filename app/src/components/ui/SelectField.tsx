import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { IconCheck, IconChevronDown } from './icons';
import { Sheet } from './Sheet';
import { Text } from './Text';

type SelectFieldProps = {
  label: string;
  placeholder: string;
  options: { value: string; label: string }[];
  value: string | null;
  onChange: (value: string) => void;
  /** Sin opciones que elegir todavía (ej. falta el nivel anterior) */
  disabled?: boolean;
  isLoading?: boolean;
  /** Mensaje de error ya traducido */
  error?: string;
};

// Campo que abre una hoja inferior con la lista de opciones (ej. provincia, cantón, distrito)
export function SelectField({ label, placeholder, options, value, onChange, disabled, isLoading, error }: SelectFieldProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View style={styles.container}>
      <Text variant="caption" weight="medium" color={colors.text.secondary}>
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: selected?.label ?? placeholder }}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[styles.field, !!error && styles.invalid, disabled && styles.disabled]}
      >
        <Text
          variant="body"
          color={selected ? colors.text.primary : colors.text.mutedIcon}
          numberOfLines={1}
          style={styles.value}
        >
          {selected?.label ?? placeholder}
        </Text>
        {isLoading ? (
          <ActivityIndicator size="small" color={colors.text.muted} />
        ) : (
          <IconChevronDown size={18} color={colors.text.muted} />
        )}
      </Pressable>
      {error ? (
        <Text variant="bodySmall" color={colors.semantic.danger.solid}>
          {error}
        </Text>
      ) : null}

      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        <FlatList
          data={options}
          keyExtractor={(option) => option.value}
          renderItem={({ item }) => {
            const isSelected = item.value === value;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              >
                <Text variant="bodyLarge" weight={isSelected ? 'semibold' : 'regular'} style={styles.value}>
                  {item.label}
                </Text>
                {isSelected ? <IconCheck size={18} color={colors.brand[500]} /> : null}
              </Pressable>
            );
          }}
        />
      </Sheet>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 6 },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 12,
      borderRadius: radii.control,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    invalid: { borderColor: colors.semantic.danger.solid },
    disabled: { opacity: 0.5 },
    value: { flex: 1 },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border.default,
    },
    pressed: { opacity: 0.7 },
  });
