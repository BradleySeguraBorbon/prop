import { useCallback, useEffect, useRef, useState } from 'react';

import type { MapBounds } from '@/components/ui';

import { searchProperties, type SearchResult } from '../api';
import type { SearchFilters } from '../search';

// Mover el mapa dispara muchos cambios seguidos: se espera a que se detenga
const DEBOUNCE_MS = 300;
// El mapa muestra más puntos que la lista de una vez
const LIMITS = { list: 50, map: 200 };

type State = { results: SearchResult[]; total: number; error: unknown; isLoading: boolean };

/**
 * Resultados de la búsqueda. En el mapa (`bounds` presente) se buscan solo los
 * que caen en la zona visible; en la lista, todos los que cumplen los filtros.
 * Solo la respuesta más reciente actualiza el estado.
 */
export function useSearchProperties(filters: SearchFilters, bounds: MapBounds | null | undefined) {
  const [state, setState] = useState<State>({ results: [], total: 0, error: null, isLoading: true });
  const requestRef = useRef(0);
  const inMap = bounds !== undefined;

  const run = useCallback(() => {
    const request = ++requestRef.current;
    setState((previous) => ({ ...previous, isLoading: true }));
    searchProperties({ filters, bounds, limit: inMap ? LIMITS.map : LIMITS.list })
      .then(({ results, total }) => {
        if (request === requestRef.current) setState({ results, total, error: null, isLoading: false });
      })
      .catch((error: unknown) => {
        if (request === requestRef.current) setState((previous) => ({ ...previous, error, isLoading: false }));
      });
  }, [filters, bounds, inMap]);

  useEffect(() => {
    // En el mapa, hasta conocer los bordes visibles no hay qué buscar
    if (bounds === null) return;
    const timer = setTimeout(run, inMap ? DEBOUNCE_MS : 0);
    return () => clearTimeout(timer);
  }, [run, bounds, inMap]);

  return { ...state, refetch: run };
}
