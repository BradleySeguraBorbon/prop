import { Camera, Map, type CameraRef, type MapRef } from '@maplibre/maplibre-react-native';
import { useImperativeHandle, useMemo, useRef } from 'react';
import { Platform, StyleSheet } from 'react-native';

import { COSTA_RICA_CENTER, COSTA_RICA_ZOOM, MAP_STYLE_URL } from './config';
import { fromLngLat, fromLngLatBounds, toLngLat, toLngLatBounds } from './convert';
import { MarkerRegistryContext, hitsMarker, type MarkerRegistry, type PressableMarker } from './markerPress';
import type { LatLng, MapViewProps } from './types';

const ANIMATION_MS = 400;

// Implementación con MapLibre de la interfaz de ./types
export function MapView({
  initialCenter = COSTA_RICA_CENTER,
  initialZoom = COSTA_RICA_ZOOM,
  interactive = true,
  onViewportChange,
  onPress,
  style,
  children,
  ref,
}: MapViewProps) {
  const mapRef = useRef<MapRef>(null);
  const cameraRef = useRef<CameraRef>(null);
  const markersRef = useRef(new globalThis.Map<string, PressableMarker>());

  const registry = useMemo<MarkerRegistry>(
    () => ({
      set: (id, marker) => markersRef.current.set(id, marker),
      remove: (id) => markersRef.current.delete(id),
    }),
    [],
  );

  useImperativeHandle(ref, () => ({
    moveTo: ({ center, zoom }) =>
      cameraRef.current?.easeTo({ center: toLngLat(center), zoom, duration: ANIMATION_MS }),
    fitBounds: (bounds) => cameraRef.current?.fitBounds(toLngLatBounds(bounds), { duration: ANIMATION_MS }),
  }));

  // En Android el toque de un marcador llega al mapa: se busca aquí (ver markerPress.ts).
  // Se revisa del último al primero, porque el último marcador se dibuja encima.
  const handlePress = async (coordinate: LatLng, point: [number, number]) => {
    if (Platform.OS === 'android' && mapRef.current) {
      const markers = [...markersRef.current.values()].reverse();
      for (const marker of markers) {
        const anchorPoint = await mapRef.current.project(toLngLat(marker.coordinate));
        if (hitsMarker(marker, anchorPoint, point)) {
          marker.onPress();
          return;
        }
      }
    }
    onPress?.(coordinate);
  };

  return (
    <MarkerRegistryContext value={registry}>
      <Map
        ref={mapRef}
        style={[styles.map, style]}
        mapStyle={MAP_STYLE_URL}
        // Android: el SurfaceView por defecto se dibuja en una capa aparte y tapa de negro
        // lo que tiene encima (encabezado, hojas modales); TextureView se compone como una vista más
        androidView="texture"
        // La atribución de OpenStreetMap es obligatoria; el logo de MapLibre no
        logo={false}
        compass={false}
        dragPan={interactive}
        touchZoom={interactive}
        doubleTapZoom={interactive}
        touchRotate={false}
        touchPitch={false}
        onPress={(event) => handlePress(fromLngLat(event.nativeEvent.lngLat), event.nativeEvent.point)}
        onRegionDidChange={
          onViewportChange &&
          ((event) => {
            const { center, zoom, bounds } = event.nativeEvent;
            onViewportChange({ center: fromLngLat(center), zoom, bounds: fromLngLatBounds(bounds) });
          })
        }
      >
        <Camera ref={cameraRef} initialViewState={{ center: toLngLat(initialCenter), zoom: initialZoom }} />
        {children}
      </Map>
    </MarkerRegistryContext>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
