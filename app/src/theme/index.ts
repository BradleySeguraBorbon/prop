import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans';

import { radii, spacing, typography } from './tokens';

// Colores y sombras dependen del modo (claro/oscuro): se leen con useTheme() o useStyles()
export { ThemeProvider, useStyles, useTheme } from './ThemeProvider';
export { lightTheme, type Theme } from './themes';

// ---------------------------------------------------------------------
// Constantes que no cambian entre modo claro y oscuro: se importan directo
// ---------------------------------------------------------------------
export { radii, spacing };

// Fuentes que se cargan al iniciar la app (ver src/app/_layout.tsx)
export const fontAssets = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
};

// En React Native cada peso es una familia distinta: fontWeight no aplica a fuentes cargadas
export const fonts = {
  heading: {
    semibold: 'PlusJakartaSans_600SemiBold',
    bold: 'PlusJakartaSans_700Bold',
  },
  body: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
  },
} as const;

// Los mockups miden 300px de ancho; un teléfono típico, unos 390. Se escalan los tamaños.
const MOCKUP_SCALE = 1.3;
const scale = (size: number) => Math.round(size * MOCKUP_SCALE);

export const fontSizes = {
  h1: scale(typography.size.h1),
  h2: scale(typography.size.h2),
  sectionTitle: scale(typography.size.sectionTitle),
  bodyLarge: scale(typography.size.bodyLarge),
  body: scale(typography.size.body),
  bodySmall: scale(typography.size.bodySmall),
  caption: scale(typography.size.caption),
  micro: scale(typography.size.micro),
} as const;
