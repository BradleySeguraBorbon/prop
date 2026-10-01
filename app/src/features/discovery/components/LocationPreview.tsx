import { StyleSheet, View } from 'react-native';

import { IconMapPinFilled, MapMarker, MapView, type LatLng } from '@/components/ui';
import { radii, useTheme } from '@/theme';

// Calle o barrio: se ve la zona sin revelar más de lo que el dueño publicó
const PREVIEW_ZOOM = 14;

// Mapa pequeño y fijo con el punto de la propiedad
export function LocationPreview({ coordinate }: { coordinate: LatLng }) {
  const { colors } = useTheme();

  return (
    <View style={styles.frame}>
      <MapView initialCenter={coordinate} initialZoom={PREVIEW_ZOOM} interactive={false}>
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
