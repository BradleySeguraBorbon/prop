import { router } from 'expo-router';

/**
 * Vuelve a Planes desde el checkout o la selección de propiedades. Ambas se abren desde
 * Planes, así que se regresa a esa pantalla en lugar de abrir otra encima (replace la duplicaría).
 */
export function backToPlans() {
  if (router.canGoBack()) router.back();
  else router.replace('/plans');
}
