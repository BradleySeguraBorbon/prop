import { useEffect, useState } from 'react';

import { fetchDivisions, type CountryCode, type Division } from '../divisions';

type Result = { key: string; options: Division[]; error: unknown };

/**
 * Opciones de un nivel del selector de ubicación. Sin padre elegido (y fuera
 * del primer nivel) no hay opciones; parentId null pide el primer nivel del país.
 */
export function useDivisions(country: CountryCode, parentId: string | null | undefined) {
  // El resultado guarda la consulta a la que corresponde: al cambiar el padre, el anterior deja de valer
  const [result, setResult] = useState<Result | null>(null);
  const key = parentId === undefined ? null : `${country}:${parentId ?? 'root'}`;

  useEffect(() => {
    if (key === null) return;
    let cancelled = false;
    fetchDivisions(country, parentId ?? null)
      .then((options) => {
        if (!cancelled) setResult({ key, options, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) setResult({ key, options: [], error });
      });
    return () => {
      cancelled = true;
    };
  }, [country, parentId, key]);

  const current = key !== null && result?.key === key ? result : null;
  return {
    options: current?.options ?? [],
    isLoading: key !== null && !current,
    error: current?.error ?? null,
  };
}
