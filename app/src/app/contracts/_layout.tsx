import { Stack } from 'expo-router';

// Pantallas de contrato fuera de las pestañas: solicitudes y, después, gestión del contrato
export default function ContractsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
