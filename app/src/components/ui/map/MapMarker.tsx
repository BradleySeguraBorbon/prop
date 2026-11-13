import { Marker } from '@maplibre/maplibre-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { toLngLat } from './convert';
import { useMarkerRegistry } from './markerPress';
import type { MapMarkerProps } from './types';

// Implementación con MapLibre de la interfaz de ./types
export function MapMarker({ id, coordinate, anchor = 'center', onPress, children }: MapMarkerProps) {
  const registry = useMarkerRegistry();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const { latitude, longitude } = coordinate;

  // Se registra con su tamaño para que el MapView detecte el toque (ver markerPress.ts)
  useEffect(() => {
    if (!registry || !onPress || !size) {
      return;
    }
    registry.set(id, { coordinate: { latitude, longitude }, anchor, ...size, onPress });
    return () => registry.remove(id);
  }, [registry, id, latitude, longitude, anchor, size, onPress]);

  return (
    <Marker id={id} lngLat={toLngLat(coordinate)} anchor={anchor} onPress={onPress && (() => onPress())}>
      <View
        collapsable={false}
        onLayout={({ nativeEvent }) => setSize({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })}
      >
        {children}
      </View>
    </Marker>
  );
}
