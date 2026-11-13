import { useState } from 'react';

import { translateError } from '@/lib/errors';

import { interpretSearch } from '../api';
import { filtersFromAi, type SearchFilters } from '../search';

// La IA interpreta el texto; onResult recibe los filtros que reemplazan a los actuales
export function useAiSearch(onResult: (filters: SearchFilters) => void) {
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // El texto mencionaba un lugar que no se encontró: se buscó sin él
  const [placeNotFound, setPlaceNotFound] = useState(false);

  async function search(text: string) {
    setIsSearching(true);
    setError(null);
    setPlaceNotFound(false);
    try {
      const response = await interpretSearch(text);
      setPlaceNotFound(!response.placeFound);
      onResult(filtersFromAi(response));
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setIsSearching(false);
    }
  }

  return { search, isSearching, error, placeNotFound };
}
