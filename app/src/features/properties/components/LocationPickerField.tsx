import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  Button,
  COSTA_RICA_CENTER,
  COSTA_RICA_ZOOM,
  IconCircleCheck,
  IconMapPin,
  IconMapPinFilled,
  LocationPreview,
  MapView,
  Sheet,
  Text,
  type LatLng,
} from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

type LocationPickerFieldProps = {
  value: LatLng | null;
  onChange: (coordinate: LatLng | null) => void;
};

// Con un punto guardado se abre cerca, a nivel de calles
const POINT_ZOOM = 16;
const PIN_SIZE = 40;

/**
 * "Seleccionar ubicación en mapa" (mockup prop_publicar_propiedad_formulario).
 * Solo fija el punto exacto: no cambia la provincia, el cantón ni el distrito. Va primero en la
 * ubicación porque PropertyForm sugiere la dirección a partir del punto si está vacía.
 */
export function LocationPickerField({ value, onChange }: LocationPickerFieldProps) {
  const { t } = useTranslation('properties');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <IconMapPin size={18} color={colors.brand[500]} />
        <Text variant="body" weight="medium" color={colors.brand[500]}>
          {value ? t('form.map.change') : t('form.map.select')}
        </Text>
      </Pressable>
      {value ? <LocationPreview coordinate={value} /> : null}
      {value ? (
        <View style={styles.status}>
          <IconCircleCheck size={16} color={colors.semantic.success.text} />
          <Text variant="bodySmall" color={colors.semantic.success.text} style={styles.fill}>
            {t('form.map.set')}
          </Text>
          <Text variant="bodySmall" weight="medium" color={colors.text.link} onPress={() => onChange(null)}>
            {t('form.map.remove')}
          </Text>
        </View>
      ) : null}
      <Text variant="bodySmall" color={colors.text.muted}>
        {t('form.map.hint')}
      </Text>

      <Sheet visible={open} title={t('form.map.title')} onClose={() => setOpen(false)}>
        <LocationPicker
          initial={value}
          onConfirm={(coordinate) => {
            onChange(coordinate);
            setOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
}

// Mapa con un pin fijo en el centro: se mueve el mapa, no el pin
function LocationPicker({ initial, onConfirm }: { initial: LatLng | null; onConfirm: (coordinate: LatLng) => void }) {
  const { t } = useTranslation('properties');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [center, setCenter] = useState<LatLng>(initial ?? COSTA_RICA_CENTER);

  return (
    <View style={styles.picker}>
      <Text variant="body" color={colors.text.secondary}>
        {t('form.map.instructions')}
      </Text>
      <View style={styles.mapFrame}>
        <MapView
          initialCenter={initial ?? COSTA_RICA_CENTER}
          initialZoom={initial ? POINT_ZOOM : COSTA_RICA_ZOOM}
          onViewportChange={(viewport) => setCenter(viewport.center)}
        />
        {/* La punta del pin marca el centro del mapa */}
        <View style={styles.pin} pointerEvents="none">
          <IconMapPinFilled size={PIN_SIZE} color={colors.brand[700]} />
        </View>
      </View>
      <Button label={t('form.map.confirm')} onPress={() => onConfirm(center)} />
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 6 },
    fill: { flex: 1 },
    button: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 14,
      paddingVertical: 11,
      borderRadius: radii.control,
      backgroundColor: colors.brand[50],
    },
    status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    pressed: { opacity: 0.85 },
    picker: { gap: 12, paddingTop: 4 },
    mapFrame: { height: 380, borderRadius: radii.card, overflow: 'hidden' },
    pin: {
      position: 'absolute',
      left: '50%',
      top: '50%',
      marginLeft: -PIN_SIZE / 2,
      marginTop: -PIN_SIZE,
    },
  });
