import { Stack } from 'expo-router';

// Pantallas de propiedad fuera de las pestañas: publicar, detalle, editar y gestores
export default function PropertiesLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
