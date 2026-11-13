import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { useKeyboardHeight } from '@/lib/useKeyboardHeight';
import { spacing, useStyles, type Theme } from '@/theme';

type Surface = 'app' | 'card' | 'brand';

type ScreenProps = {
  children: ReactNode;
  /** Contenido desplazable, para formularios o pantallas largas */
  scroll?: boolean;
  /** Fondo: app (general), card (formularios) o brand (bienvenida) */
  surface?: Surface;
  /** Elemento fijo arriba, fuera del scroll (ej. <Header />) */
  header?: ReactNode;
  /** Bordes con margen seguro; dentro de las pestañas se omite 'bottom', que ya cubre la barra */
  edges?: Edge[];
  /**
   * La pantalla empieza con una banda de color que pasa detrás de la barra de estado
   * (ej. Gestión de contrato, Panel de propiedades). Screen no deja margen arriba:
   * la banda lo suma con useSafeAreaInsets().top. Abajo, los lados y el teclado siguen igual.
   */
  bleedTop?: boolean;
  /** Sin el margen interno de pantalla (contenido a todo el ancho, ej. con su propio scroll) */
  flush?: boolean;
  style?: ViewStyle;
};

const ALL_EDGES: Edge[] = ['top', 'bottom', 'left', 'right'];

/**
 * Contenedor base de toda pantalla: fondo, márgenes seguros y teclado.
 * Las pantallas no calculan márgenes por su cuenta; los modales usan Sheet, que hace lo mismo.
 */
export function Screen({
  children,
  scroll = false,
  surface = 'app',
  header,
  edges = ALL_EDGES,
  bleedTop = false,
  flush = false,
  style,
}: ScreenProps) {
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const safeEdges = bleedTop ? edges.filter((edge) => edge !== 'top') : edges;

  // Android va de borde a borde: la ventana no se achica con el teclado y KeyboardAvoidingView
  // no hace nada, así que se deja su alto como margen (menos lo que ya cubre el borde inferior)
  const androidKeyboard =
    Platform.OS === 'android' && keyboard > 0
      ? { paddingBottom: Math.max(keyboard - (safeEdges.includes('bottom') ? insets.bottom : 0), 0) }
      : null;

  const padding = flush ? null : styles.content;
  const content = scroll ? (
    <ScrollView contentContainerStyle={[styles.grow, padding, style]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.grow, styles.fill, padding, style]}>{children}</View>
  );

  return (
    <SafeAreaView style={[styles.fill, styles[surface]]} edges={safeEdges}>
      {header}
      <KeyboardAvoidingView style={[styles.fill, androidKeyboard]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {content}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    fill: { flex: 1 },
    grow: { flexGrow: 1 },
    app: { backgroundColor: colors.surface.app },
    card: { backgroundColor: colors.surface.card },
    brand: { backgroundColor: colors.brand[500] },
    content: { paddingHorizontal: spacing.screenX * 1.5, paddingVertical: spacing.sectionY * 1.5 },
  });
