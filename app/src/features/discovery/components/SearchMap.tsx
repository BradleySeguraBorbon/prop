import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { COSTA_RICA_CENTER, COSTA_RICA_ZOOM, MapMarker, MapView, type MapBounds, type MapHandle } from '@/components/ui';
import { useFormatters } from '@/lib/format';

import { searchProperties, type SearchResult } from '../api';
import { boundsAround, zoneDivision, type SearchFilters } from '../search';
import { PriceMarker } from './PriceMarker';
import { SearchResultCard } from './SearchResultCard';

type SearchMapProps = {
  filters: SearchFilters;
  results: SearchResult[];
  /** Bordes visibles: la pantalla busca dentro de ellos */
  onBoundsChange: (bounds: MapBounds) => void;
  /** Cambia al limpiar todos los filtros: el mapa vuelve a la vista inicial */
  resetCount: number;
};

const CARD_GAP = 10;
const SIDE = 16;

// Vista de mapa de la búsqueda: un marcador con el precio por propiedad y sus tarjetas abajo
export function SearchMap({ filters, results, resetCount, onBoundsChange }: SearchMapProps) {
  const format = useFormatters();
  const { width } = useWindowDimensions();
  const mapRef = useRef<MapHandle>(null);
  const carouselRef = useRef<ScrollView>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // El carrusel solo cambia la selección cuando lo desliza el usuario; al moverlo
  // desde un marcador, sus eventos pasarían por las tarjetas intermedias
  const draggingRef = useRef(false);

  // Solo las que tienen coordenadas se pueden dibujar
  const located = results.filter(
    (result): result is SearchResult & { latitude: number; longitude: number } =>
      result.latitude !== null && result.longitude !== null,
  );
  const cardWidth = width - SIDE * 2 - 40;
  const selected = located.some((result) => result.id === selectedId) ? selectedId : (located[0]?.id ?? null);

  // Al elegir una zona, el mapa se ajusta a lo que hay en ella (sin limitar por los bordes actuales)
  const zoneId = zoneDivision(filters.zone)?.id ?? null;
  const fitToZone = useEffectEvent(async (isCancelled: () => boolean) => {
    const { results: inZone } = await searchProperties({ filters, limit: 200 });
    const bounds = boundsAround(
      inZone.flatMap((result) =>
        result.latitude !== null && result.longitude !== null ? [{ latitude: result.latitude, longitude: result.longitude }] : [],
      ),
    );
    if (!isCancelled() && bounds) mapRef.current?.fitBounds(bounds);
  });
  useEffect(() => {
    if (!zoneId) return;
    let cancelled = false;
    // Si falla, el mapa se queda donde está y la búsqueda normal informa el error
    fitToZone(() => cancelled).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [zoneId]);

  // Un lugar de la búsqueda con IA centra el mapa en su zona, haya o no resultados en ella
  const area = filters.area;
  useEffect(() => {
    if (area) mapRef.current?.fitBounds(area.bounds);
  }, [area]);

  useEffect(() => {
    if (resetCount > 0) mapRef.current?.moveTo({ center: COSTA_RICA_CENTER, zoom: COSTA_RICA_ZOOM });
  }, [resetCount]);

  function selectFromMarker(id: string) {
    setSelectedId(id);
    const index = located.findIndex((result) => result.id === id);
    carouselRef.current?.scrollTo({ x: index * (cardWidth + CARD_GAP), animated: true });
  }

  return (
    <View style={styles.fill}>
      <MapView ref={mapRef} onViewportChange={({ bounds }) => onBoundsChange(bounds)}>
        {located.map((result) => (
          <MapMarker
            key={result.id}
            id={result.id}
            coordinate={{ latitude: result.latitude, longitude: result.longitude }}
            anchor="bottom"
            onPress={() => selectFromMarker(result.id)}
          >
            <PriceMarker label={format.compactCurrency(result.monthly_price)} selected={result.id === selected} />
          </MapMarker>
        ))}
      </MapView>

      {located.length > 0 ? (
        <ScrollView
          ref={carouselRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardWidth + CARD_GAP}
          decelerationRate="fast"
          style={styles.carousel}
          contentContainerStyle={styles.cards}
          onScrollBeginDrag={() => {
            draggingRef.current = true;
          }}
          onMomentumScrollEnd={(event) => {
            if (!draggingRef.current) return;
            draggingRef.current = false;
            const index = Math.round(event.nativeEvent.contentOffset.x / (cardWidth + CARD_GAP));
            const result = located[index];
            if (result) setSelectedId(result.id);
          }}
        >
          {located.map((result) => (
            <SearchResultCard key={result.id} result={result} variant="floating" style={{ width: cardWidth }} />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  carousel: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  cards: { gap: CARD_GAP, paddingHorizontal: SIDE, paddingTop: 10, paddingBottom: 16 },
});
