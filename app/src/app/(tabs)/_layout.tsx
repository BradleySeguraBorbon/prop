import { Tabs } from 'expo-router';

// Provisional (etapa 2): una sola pestaña y sin barra.
// Las pestañas por rol (ver app/README.md) llegan en el siguiente bloque.
export default function TabsLayout() {
  return <Tabs screenOptions={{ headerShown: false, tabBarStyle: { display: 'none' } }} />;
}
