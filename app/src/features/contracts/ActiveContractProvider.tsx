import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';

import { fetchActiveContract, type ActiveContract } from './api';

type ActiveContractState = {
  /** Contrato activo del inquilino con sesión; null si no tiene o si el rol no es inquilino */
  contract: ActiveContract | null;
  /** true solo en la primera carga, para no cambiar las pestañas mientras se resuelve */
  isLoading: boolean;
  /** Vuelve a consultar, ej. al enfocar el inicio (el dueño pudo crear o finalizar el contrato) */
  refresh: () => void;
};

const ActiveContractContext = createContext<ActiveContractState | null>(null);

/**
 * Las pestañas del inquilino dependen de si tiene un contrato activo
 * (Contrato o Guardados; ver docs/app/architecture.md). Se consulta una vez por usuario
 * y se comparte con el inicio.
 */
export function ActiveContractProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const tenantId = profile?.role === 'inquilino' ? profile.id : null;

  // El resultado se guarda junto al inquilino al que pertenece, como el perfil en AuthProvider
  const [loaded, setLoaded] = useState<{ tenantId: string; contract: ActiveContract | null } | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!tenantId) return;

    let cancelled = false;
    fetchActiveContract(tenantId)
      .then((contract) => {
        if (cancelled) return;
        // Si nada cambió se conserva el mismo objeto, para no repetir las consultas que dependen de él
        setLoaded((previous) =>
          previous?.tenantId === tenantId && JSON.stringify(previous.contract) === JSON.stringify(contract)
            ? previous
            : { tenantId, contract },
        );
      })
      .catch(() => {
        // Sin conexión se trata como "sin contrato": el inicio mostrará su propio error al consultar
        if (!cancelled) setLoaded((previous) => (previous?.tenantId === tenantId ? previous : { tenantId, contract: null }));
      });

    return () => {
      cancelled = true;
    };
  }, [tenantId, version]);

  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  const isCurrent = !!tenantId && loaded?.tenantId === tenantId;
  const value: ActiveContractState = {
    contract: isCurrent ? loaded.contract : null,
    isLoading: !!tenantId && !isCurrent,
    refresh,
  };

  return <ActiveContractContext.Provider value={value}>{children}</ActiveContractContext.Provider>;
}

export function useActiveContract(): ActiveContractState {
  const context = useContext(ActiveContractContext);
  if (!context) {
    throw new Error('useActiveContract must be used inside <ActiveContractProvider>');
  }
  return context;
}
