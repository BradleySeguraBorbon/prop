import type { ReactElement, ReactNode, Ref } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/**
 * Interfaz del mapa, independiente del proveedor. Las features solo usan estos
 * tipos; cambiar de MapLibre a Google Maps es reescribir los componentes de esta
 * carpeta con la misma interfaz (ver docs/app/architecture.md).
 */

export type LatLng = { latitude: number; longitude: number };

// Bordes visibles del mapa, en grados
export type MapBounds = { north: number; south: number; east: number; west: number };

// Lo que el mapa muestra al terminar un movimiento
export type MapViewport = { center: LatLng; zoom: number; bounds: MapBounds };

export type MapCameraTarget = { center: LatLng; zoom?: number };

// Acciones sobre la cámara, por ref
export type MapHandle = {
  moveTo: (target: MapCameraTarget) => void;
  fitBounds: (bounds: MapBounds) => void;
};

export type MapViewProps = {
  initialCenter?: LatLng;
  /** Nivel de zoom estilo web (0 = mundo, ~15 = calles); ambos proveedores lo usan */
  initialZoom?: number;
  /** false: mapa fijo, sin gestos (por ejemplo, el mapa pequeño de un detalle) */
  interactive?: boolean;
  /** Se llama cuando el mapa se detiene tras moverse, también al cargar */
  onViewportChange?: (viewport: MapViewport) => void;
  onPress?: (coordinate: LatLng) => void;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  ref?: Ref<MapHandle>;
};

export type MapMarkerProps = {
  id: string;
  coordinate: LatLng;
  /** Qué punto del contenido cae sobre la coordenada: el centro o el borde inferior (un pin) */
  anchor?: 'center' | 'bottom';
  onPress?: () => void;
  /** Vista de React que se dibuja como marcador (por ejemplo, la burbuja con el precio) */
  children: ReactElement;
};
