import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';
import NativeMapView, { Marker, type Region } from 'react-native-maps';

// Envoltorio de react-native-maps: las features importan el mapa y los marcadores desde
// aquí, así cambiar de librería (por ejemplo a expo-maps) no toca las pantallas.
export { Marker as MapMarker, type Region as MapRegion };

// Costa Rica completa: centro aproximado del país con zoom nacional
export const COSTA_RICA_REGION: Region = {
  latitude: 9.75,
  longitude: -84.1,
  latitudeDelta: 4,
  longitudeDelta: 4,
};

type MapViewProps = ComponentProps<typeof NativeMapView>;

export function MapView({ initialRegion = COSTA_RICA_REGION, style, ...props }: MapViewProps) {
  return (
    <NativeMapView
      initialRegion={initialRegion}
      showsPointsOfInterests={false}
      toolbarEnabled={false}
      style={[styles.map, style]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
