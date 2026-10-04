import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { parseISODate, toISODate } from '@/lib/dates';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { IconCalendar, IconX } from './icons';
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
  /** Fecha con el mes completo ("12 de septiembre de 2026"), como en Agregar evento */
  longFormat?: boolean;
  /** Etiqueta dentro del campo, a la izquierda, y la fecha a la derecha (ej. aviso de pago sobre la tarjeta de marca) */
  inlineLabel?: boolean;
};

/**
 * Campo de fecha. En Android abre el diálogo de Material. En iOS, con una fecha
 * elegida, muestra el selector compacto nativo (abre su propio popover, así que
 * funciona dentro de una hoja sin abrir otra); vacío, al tocarlo toma el día inicial.
 * El diálogo de Android trabaja con la medianoche UTC del día elegido: se le pasa
 * y se lee así, para que en Costa Rica (UTC-6) no se corra al día anterior.
 */
export function DateField({ label, placeholder, value, onChange, onClear, minimumDate, error, longFormat, inlineLabel = false }: DateFieldProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const [open, setOpen] = useState(false);
  const formatDate = longFormat ? format.longDate : format.mediumDate;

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
      {inlineLabel ? null : (
        <Text variant="caption" weight="medium" color={colors.text.secondary}>
          {label}
        </Text>
      )}
      <View style={[styles.field, !!error && styles.invalid]}>
        {inlineLabel ? (
          <Text variant="body" style={styles.value} numberOfLines={1}>
            {label}
          </Text>
        ) : null}
        {Platform.OS === 'ios' && value ? (
          <View style={styles.press}>
            <DateTimePicker
              value={current}
              minimumDate={minimum}
              display="compact"
              accentColor={colors.brand[500]}
              onValueChange={(_, date) => select(date)}
            />
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityValue={{
              text: value ? formatDate(value) : placeholder,
            }}
            onPress={() => (Platform.OS === 'ios' ? onChange(toISODate(current)) : setOpen(true))}
            style={[styles.press, inlineLabel && styles.pressInline]}
          >
            <Text
              variant="body"
              color={inlineLabel ? colors.text.onTint : value ? colors.text.primary : colors.text.mutedIcon}
              numberOfLines={1}
              style={!inlineLabel && styles.value}
            >
              {value ? formatDate(value) : placeholder}
            </Text>
            {value && onClear ? null : <IconCalendar size={18} color={colors.brand[700]} />}
          </Pressable>
        )}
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
    pressInline: { flex: 0, justifyContent: 'flex-end' },
    press: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      alignSelf: 'stretch',
    },
    value: { flex: 1 },
  });
