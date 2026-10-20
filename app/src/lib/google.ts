import { GoogleSignin } from '@react-native-google-signin/google-signin';

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

/**
 * Inicio con Google: selector de cuentas nativo, cuyo idToken se canjea en Supabase
 * (signInWithIdToken). El client ID es el del cliente "Web" de Google Cloud, el mismo de Supabase;
 * el cliente "Android" solo registra el paquete y el SHA-1, no se usa en el código.
 */
let configured = false;

export function configureGoogle() {
  if (configured) return;
  if (!webClientId) {
    throw new Error('Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in app/.env');
  }
  GoogleSignin.configure({ webClientId });
  configured = true;
}

/** Olvida la cuenta elegida, para que el próximo inicio vuelva a mostrar el selector */
export async function signOutGoogle() {
  try {
    configureGoogle();
    await GoogleSignin.signOut();
  } catch {
    // Sin cuenta de Google o sin configurar: no hay nada que cerrar
  }
}

/**
 * Nombre y apellido de la cuenta de Google con la que se inició sesión. Supabase guarda en `name`
 * el nombre completo, así que para separarlos se usa la cuenta que recuerda el selector.
 */
export function getGoogleNames() {
  try {
    configureGoogle();
    const user = GoogleSignin.getCurrentUser()?.user;
    return { name: user?.givenName ?? null, lastName: user?.familyName ?? null };
  } catch {
    return { name: null, lastName: null };
  }
}
