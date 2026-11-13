import { StyleSheet, View } from 'react-native';

import { radii, useTheme } from '@/theme';

import { IconMapPinFilled } from '../icons';
import { MapMarker } from './MapMarker';
import { MapView } from './MapView';
import type { LatLng } from './types';

// Calle o barrio: se ve la zona sin revelar más de lo que el dueño publicó
const PREVIEW_ZOOM = 14;

// Mapa pequeño y fijo con el punto de una propiedad (detalle público, gestión y formulario)
export function LocationPreview({ coordinate }: { coordinate: LatLng }) {
  const { colors } = useTheme();
  const { latitude, longitude } = coordinate;

  return (
    <View style={styles.frame}>
      {/* La vista inicial solo se aplica al montar: si el punto cambia, se vuelve a montar */}
      <MapView key={`${latitude},${longitude}`} initialCenter={coordinate} initialZoom={PREVIEW_ZOOM} interactive={false}>
        <MapMarker id="property" coordinate={coordinate} anchor="bottom">
          <IconMapPinFilled size={36} color={colors.brand[700]} />
        </MapMarker>
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: 180, borderRadius: radii.card, overflow: 'hidden' },
});
