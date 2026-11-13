import type { LatLng } from './types';

// Estilo de mapa de OpenFreeMap: gratis, sin clave ni registro. Se puede cambiar por
// otro proveedor de estilos (MapTiler, Stadia) sin tocar código.
export const MAP_STYLE_URL = process.env.EXPO_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/liberty';

// Costa Rica completa
export const COSTA_RICA_CENTER: LatLng = { latitude: 9.75, longitude: -84.1 };
export const COSTA_RICA_ZOOM = 6.5;
