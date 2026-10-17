import { useEffect, useState } from 'react';

import { exchangeOnce } from '../exchangeCode';

type ConfirmState = 'checking' | 'signedIn' | 'confirmed';

/**
 * Confirmar el correo desde el enlace de registro. El código se canjea por una sesión (PKCE) y la
 * app entra con la cuenta. Si no se puede canjear (otro dispositivo, enlace vencido o usado), la
 * cuenta igual quedó confirmada al abrir el enlace: solo falta iniciar sesión.
 */
export function useConfirmEmail(code: string | undefined): ConfirmState {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    if (!code) return;

    let cancelled = false;
    exchangeOnce(code).then((ok) => {
      if (!cancelled) setSignedIn(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (!code) return 'confirmed';
  if (signedIn === null) return 'checking';
  return signedIn ? 'signedIn' : 'confirmed';
}
