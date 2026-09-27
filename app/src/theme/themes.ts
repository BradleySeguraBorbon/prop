import { colors, shadows } from './tokens';

// ---------------------------------------------------------------------
// Lo que cambia entre modos: colores, sombras y barra de estado.
// Los componentes lo leen con useTheme() / useStyles(), nunca importando tokens.
// ---------------------------------------------------------------------

// Mismo árbol de claves que el tema claro, pero con valores libres, para que
// un futuro darkTheme deba definir exactamente las mismas claves.
type Widen<T> = T extends string ? string : T extends number ? number : { [K in keyof T]: Widen<T[K]> };

export type Theme = {
  colors: Widen<typeof colors>;
  shadows: Widen<typeof shadows>;
  statusBar: 'dark' | 'light';
};

export const lightTheme: Theme = {
  colors,
  shadows,
  statusBar: 'dark', // contenido oscuro sobre fondo claro
};
