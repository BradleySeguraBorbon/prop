import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { parseISODate, toISODate } from '@/lib/dates';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { IconCalendar, IconX } from './icons';
import { Sheet } from './Sheet';
import { Text } from './Text';

type DateFieldProps = {
  label: string;
  placeholder: string;
  /** Fecha de calendario "YYYY-MM-DD", o null */
  value: string | null;
  onChange: (value: string) => void;
  /** Si se pasa, el campo se puede vaciar (ej. una fecha opcional) */
  onClear?: () => void;
  /** Primer día elegible, "YYYY-MM-DD" */
  minimumDate?: string;
  /** Mensaje de error ya traducido */
  error?: string;
};

/**
 * Campo de fecha. En Android abre el diálogo de Material; en iOS, el calendario
 * dentro de una hoja inferior.
 * El diálogo de Android trabaja con la medianoche UTC del día elegido: se le pasa
 * y se lee así, para que en Costa Rica (UTC-6) no se corra al día anterior.
 */
export function DateField({ label, placeholder, value, onChange, onClear, minimumDate, error }: DateFieldProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const [open, setOpen] = useState(false);

  const current = value ? parseISODate(value) : minimumDate ? parseISODate(minimumDate) : new Date();
  const minimum = minimumDate ? parseISODate(minimumDate) : undefined;

  function select(date: Date) {
    setOpen(false);
    onChange(
      Platform.OS === 'android'
        ? toISODate(new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
        : toISODate(date),
    );
  }

  return (
    <View style={styles.container}>
      <Text variant="bodySmall" weight="medium" color={colors.text.secondary}>
        {label}
      </Text>
      <View style={[styles.field, !!error && styles.invalid]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityValue={{
            text: value ? format.mediumDate(value) : placeholder,
          }}
          onPress={() => setOpen(true)}
          style={styles.press}
        >
          <Text
            variant="bodyLarge"
            color={value ? colors.text.primary : colors.text.mutedIcon}
            numberOfLines={1}
            style={styles.value}
          >
            {value ? format.mediumDate(value) : placeholder}
          </Text>
          {value && onClear ? null : <IconCalendar size={18} color={colors.brand[700]} />}
        </Pressable>
        {/* Una fecha opcional ya elegida cambia el calendario por el botón de borrar */}
        {value && onClear ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('actions.clear')} hitSlop={8} onPress={onClear}>
            <IconX size={18} color={colors.text.muted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="bodySmall" color={colors.semantic.danger.solid}>
          {error}
        </Text>
      ) : null}

      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={new Date(Date.UTC(current.getFullYear(), current.getMonth(), current.getDate()))}
          minimumDate={minimum}
          accentColor={colors.brand[500]}
          positiveButton={{ label: t('actions.select') }}
          negativeButton={{ label: t('actions.cancel') }}
          onValueChange={(_, date) => select(date)}
          onDismiss={() => setOpen(false)}
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
          <DateTimePicker
            value={current}
            minimumDate={minimum}
            display="inline"
            accentColor={colors.brand[500]}
            onValueChange={(_, date) => select(date)}
          />
        </Sheet>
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
      gap: 8,
      minHeight: 48,
      paddingHorizontal: 14,
      borderRadius: radii.control,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    invalid: { borderColor: colors.semantic.danger.solid },
    press: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      alignSelf: 'stretch',
    },
    value: { flex: 1 },
  });
