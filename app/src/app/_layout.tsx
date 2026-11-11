import '@/lib/i18n';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { ActiveContractProvider, useActiveContract } from '@/features/contracts/ActiveContractProvider';
import { useStoredLanguage } from '@/lib/i18n/language';
import { fontAssets, ThemeProvider } from '@/theme';

// El splash nativo se mantiene hasta tener fuentes, idioma, sesión, perfil y, si es inquilino, su contrato activo
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  // GestureHandlerRootView: los gestos propios (ej. la galería de fotos) conviven con el scroll nativo
  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider>
        <AuthProvider>
          <ActiveContractProvider>
            <SplashScreenController />
            <RootNavigator />
          </ActiveContractProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });

// Las pestañas del inquilino dependen del contrato: esperarlo evita que la barra cambie al abrir
function SplashScreenController() {
  const { isLoading: authLoading } = useAuth();
  const { isLoading: contractLoading } = useActiveContract();
  const languageReady = useStoredLanguage();

  if (!authLoading && !contractLoading && languageReady) {
    SplashScreen.hide();
  }

  return null;
}

// Sin sesión solo existe (auth); con sesión, solo (tabs). Al cambiar la sesión,
// Expo Router redirige solo y borra el historial del grupo que quedó protegido.
// Una cuenta nueva de Google ve solo complete-profile hasta elegir su rol.
function RootNavigator() {
  const { session, profile } = useAuth();
  const needsProfile = !!session && profile?.role_selected === false;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={needsProfile}>
        <Stack.Screen name="complete-profile" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && !needsProfile}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="properties" />
        <Stack.Screen name="contracts" />
        <Stack.Screen name="search" />
        <Stack.Screen name="plans" />
        <Stack.Screen name="checkout" />
        <Stack.Screen name="profile/edit" />
        <Stack.Screen name="settings" />
      </Stack.Protected>
      {/* Van al final: la ruta inicial es la primera de la lista. Los enlaces del correo (recuperar
          contraseña y confirmar cuenta) abren la app con una sesión nueva, así que estas rutas
          no dependen de la sesión */}
      <Stack.Screen name="reset-password" />
      <Stack.Screen name="confirm-email" />
    </Stack>
  );
}
