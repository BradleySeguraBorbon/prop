import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { lightTheme, type Theme } from './themes';

const ThemeContext = createContext<Theme>(lightTheme);

/**
 * Tema activo de la app. Hoy solo existe el claro.
 * Para agregar el modo oscuro:
 *   1. Crear darkTheme en theme/themes.ts (el tipo Theme obliga a definir las mismas claves).
 *   2. Elegir aquí entre lightTheme y darkTheme con useColorScheme() o la preferencia del usuario.
 *   3. Cambiar "userInterfaceStyle" a "automatic" en app.json.
 * Las pantallas no cambian, porque todas leen los colores con useTheme() o useStyles().
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = lightTheme;

  return (
    <ThemeContext.Provider value={theme}>
      <StatusBar style={theme.statusBar} />
      {/*
        Botones de navegación de Android con el mismo tono que la barra de estado: 'dark' = botones
        oscuros, igual que en StatusBar (así lo aplica el plugin, aunque la doc de tipos diga lo contrario).
      */}
      <NavigationBar style={theme.statusBar} />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/**
 * Estilos que dependen del tema. La fábrica se declara fuera del componente:
 *   const createStyles = ({ colors }: Theme) => StyleSheet.create({ ... });
 *   const styles = useStyles(createStyles);
 */
export function useStyles<T>(factory: (theme: Theme) => T): T {
  const theme = useTheme();
  return useMemo(() => factory(theme), [factory, theme]);
}
