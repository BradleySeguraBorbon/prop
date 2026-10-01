import type { LngLat, LngLatBounds } from '@maplibre/maplibre-react-native';

import type { LatLng, MapBounds } from './types';

// MapLibre usa [longitud, latitud] y bordes [oeste, sur, este, norte]
export const toLngLat = ({ latitude, longitude }: LatLng): LngLat => [longitude, latitude];

export const fromLngLat = ([longitude, latitude]: LngLat): LatLng => ({ latitude, longitude });

export const toLngLatBounds = ({ west, south, east, north }: MapBounds): LngLatBounds => [west, south, east, north];

export const fromLngLatBounds = ([west, south, east, north]: LngLatBounds): MapBounds => ({ north, south, east, west });
