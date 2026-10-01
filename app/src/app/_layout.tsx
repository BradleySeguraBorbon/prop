import '@/lib/i18n';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { ActiveContractProvider, useActiveContract } from '@/features/contracts/ActiveContractProvider';
import { fontAssets, ThemeProvider } from '@/theme';

// El splash nativo se mantiene hasta tener fuentes, sesión, perfil y, si es inquilino, su contrato activo
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <ActiveContractProvider>
          <SplashScreenController />
          <RootNavigator />
        </ActiveContractProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

// Las pestañas del inquilino dependen del contrato: esperarlo evita que la barra cambie al abrir
function SplashScreenController() {
  const { isLoading: authLoading } = useAuth();
  const { isLoading: contractLoading } = useActiveContract();

  if (!authLoading && !contractLoading) {
    SplashScreen.hide();
  }

  return null;
}

// Sin sesión solo existe (auth); con sesión, solo (tabs). Al cambiar la sesión,
// Expo Router redirige solo y borra el historial del grupo que quedó protegido.
function RootNavigator() {
  const { session } = useAuth();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="properties" />
        <Stack.Screen name="contracts" />
        <Stack.Screen name="search" />
      </Stack.Protected>
    </Stack>
  );
}
