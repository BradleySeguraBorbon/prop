import { createContext, useContext } from 'react';

import type { LatLng, MapMarkerProps } from './types';

/**
 * Detección propia del toque en marcadores (Android).
 *
 * En Android, MapLibre no entrega de forma confiable el toque de un Marker en
 * dispositivos físicos (maplibre-react-native#1018, #557): el toque llega al mapa.
 * Por eso cada marcador se registra con su tamaño y el MapView revisa, en cada
 * toque al mapa, si cayó sobre alguno.
 */

export type PressableMarker = {
  coordinate: LatLng;
  anchor: NonNullable<MapMarkerProps['anchor']>;
  width: number;
  height: number;
  onPress: () => void;
};

export type MarkerRegistry = {
  set: (id: string, marker: PressableMarker) => void;
  remove: (id: string) => void;
};

export const MarkerRegistryContext = createContext<MarkerRegistry | null>(null);

export const useMarkerRegistry = () => useContext(MarkerRegistryContext);

// Margen extra alrededor del marcador, para que no exija un toque exacto
const SLOP = 8;

/** ¿El punto tocado cae sobre el marcador, cuyo ancla está en anchorPoint? */
export function hitsMarker(marker: PressableMarker, anchorPoint: [number, number], press: [number, number]) {
  const [ax, ay] = anchorPoint;
  const [px, py] = press;
  const left = ax - marker.width / 2;
  const top = marker.anchor === 'bottom' ? ay - marker.height : ay - marker.height / 2;

  return (
    px >= left - SLOP &&
    px <= left + marker.width + SLOP &&
    py >= top - SLOP &&
    py <= top + marker.height + SLOP
  );
}
