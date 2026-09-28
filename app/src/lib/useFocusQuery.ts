import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

type QueryState<T> = {
  data: T | undefined;
  error: unknown;
  /** true solo en la primera carga; al refrescar se conservan los datos anteriores */
  isLoading: boolean;
  refetch: () => void;
};

/**
 * Consulta que se repite cada vez que la pantalla gana el foco, para que
 * los datos estén al día al volver de otra pestaña o pantalla.
 * `fetcher` devuelve los datos o lanza el error de Supabase. Debe ser estable
 * (useCallback o una función de módulo): si cambia, se vuelve a consultar.
 */
export function useFocusQuery<T>(fetcher: () => Promise<T>): QueryState<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<unknown>(null);
  const [isLoading, setIsLoading] = useState(true);
  const requestRef = useRef(0);

  const run = useCallback(() => {
    // Solo la respuesta más reciente actualiza el estado
    const request = ++requestRef.current;
    fetcher()
      .then((result) => {
        if (request !== requestRef.current) return;
        setData(result);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (request !== requestRef.current) return;
        setError(reason);
      })
      .finally(() => {
        if (request === requestRef.current) setIsLoading(false);
      });
  }, [fetcher]);

  useFocusEffect(run);

  const refetch = useCallback(() => {
    setIsLoading(true);
    run();
  }, [run]);

  return { data, error, isLoading, refetch };
}
