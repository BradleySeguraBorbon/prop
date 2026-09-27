import { Stack } from 'expo-router';

// Al llegar sin sesión se abre la bienvenida, no la primera ruta en orden alfabético
export const unstable_settings = {
  initialRouteName: 'welcome',
};

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
