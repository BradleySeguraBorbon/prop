import { useState } from 'react';

import { signOutGoogle } from '@/lib/google';
import { supabase } from '@/lib/supabase';

// Cierra la sesión; la navegación se actualiza sola porque AuthProvider escucha el cambio
export function useSignOut() {
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function signOut() {
    setIsSigningOut(true);
    try {
      await Promise.all([supabase.auth.signOut(), signOutGoogle()]);
    } finally {
      setIsSigningOut(false);
    }
  }

  return { signOut, isSigningOut };
}
