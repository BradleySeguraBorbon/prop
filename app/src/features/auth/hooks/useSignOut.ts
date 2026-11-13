import { useState } from 'react';

import { signOutGoogle } from '@/lib/google';
import { supabase } from '@/lib/supabase';

// Cierra la sesión; la navegación se actualiza sola porque AuthProvider escucha el cambio
export function useSignOut() {
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function signOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      // allSettled: si Google falla (o no se entró con Google), la sesión de Supabase se cierra igual
      await Promise.allSettled([supabase.auth.signOut(), signOutGoogle()]);
    } finally {
      setIsSigningOut(false);
    }
  }

  return { signOut, isSigningOut };
}
