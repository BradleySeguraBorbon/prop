import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { supabase } from '@/lib/supabase';

import type { Profile } from './types';

type AuthState = {
  session: Session | null;
  /** Fila de public.users del usuario con sesión; trae el rol */
  profile: Profile | null;
  /** true mientras se resuelve la sesión guardada y su perfil */
  isLoading: boolean;
  /** Vuelve a leer el perfil, ej. tras editarlo */
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  // El perfil se guarda junto al usuario al que pertenece, para saber si está al día
  const [loadedProfile, setLoadedProfile] = useState<{ userId: string; profile: Profile | null } | null>(null);

  // Sesión: la guardada al abrir la app y cualquier cambio posterior (login, logout, refresh)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionLoaded(true);
    });

    // Sin llamadas a Supabase dentro del callback: la guía de supabase-js advierte bloqueos
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  // Perfil: se consulta cada vez que cambia el usuario de la sesión
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    fetchProfile(userId).then((data) => {
      if (!cancelled) setLoadedProfile({ userId, profile: data });
    });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    const data = await fetchProfile(userId);
    setLoadedProfile({ userId, profile: data });
  }, [userId]);

  // Sin usuario no hay perfil que esperar; con usuario, el perfil debe ser el suyo
  const profileReady = !userId || loadedProfile?.userId === userId;
  const profile = userId && loadedProfile?.userId === userId ? loadedProfile.profile : null;
  const isLoading = !sessionLoaded || !profileReady;

  return <AuthContext.Provider value={{ session, profile, isLoading, refreshProfile }}>{children}</AuthContext.Provider>;
}

async function fetchProfile(userId: string) {
  const { data } = await supabase.from('users').select('*').eq('id', userId).single();
  return data;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return context;
}
