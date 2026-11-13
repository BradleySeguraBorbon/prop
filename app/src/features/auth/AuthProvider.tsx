import AsyncStorage from '@react-native-async-storage/async-storage';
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

// Marca guardada mientras una recuperación de contraseña está sin terminar
const RECOVERY_KEY = 'prop.password-recovery';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [storedSession, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  // Canjear el enlace de recuperar contraseña crea una sesión que no es un inicio de sesión: la app
  // no la ve hasta que se guarda la contraseña nueva
  const [recovering, setRecovering] = useState(false);
  const session = recovering ? null : storedSession;
  // El perfil se guarda junto al usuario al que pertenece, para saber si está al día
  const [loadedProfile, setLoadedProfile] = useState<{ userId: string; profile: Profile | null } | null>(null);

  // Sesión: la guardada al abrir la app y cualquier cambio posterior (login, logout, refresh)
  useEffect(() => {
    // Una recuperación pendiente al abrir la app es una que se abandonó: se cierra su sesión
    async function loadStoredSession() {
      const { data } = await supabase.auth.getSession();
      if (data.session && (await AsyncStorage.getItem(RECOVERY_KEY))) {
        await supabase.auth.signOut();
        setSession(null);
      } else {
        setSession(data.session);
      }
      setSessionLoaded(true);
    }
    loadStoredSession();

    // Sin llamadas a Supabase dentro del callback: la guía de supabase-js advierte bloqueos
    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      if (event === 'PASSWORD_RECOVERY') {
        setRecovering(true);
        AsyncStorage.setItem(RECOVERY_KEY, '1');
      } else if (event === 'USER_UPDATED' || event === 'SIGNED_OUT') {
        // La contraseña quedó guardada, o se canceló: la sesión pasa a ser una normal o desaparece
        setRecovering(false);
        AsyncStorage.removeItem(RECOVERY_KEY);
      }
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
