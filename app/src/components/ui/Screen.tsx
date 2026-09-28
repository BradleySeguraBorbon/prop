import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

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
  style?: ViewStyle;
};

const ALL_EDGES: Edge[] = ['top', 'bottom', 'left', 'right'];

// Contenedor base de pantalla: fondo, márgenes seguros y teclado
export function Screen({ children, scroll = false, surface = 'app', header, edges = ALL_EDGES, style }: ScreenProps) {
  const styles = useStyles(createStyles);

  const content = scroll ? (
    <ScrollView contentContainerStyle={[styles.content, style]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill, style]}>{children}</View>
  );

  return (
    <SafeAreaView style={[styles.fill, styles[surface]]} edges={edges}>
      {header}
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {content}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    fill: { flex: 1 },
    app: { backgroundColor: colors.surface.app },
    card: { backgroundColor: colors.surface.card },
    brand: { backgroundColor: colors.brand[500] },
    content: { flexGrow: 1, paddingHorizontal: spacing.screenX * 1.5, paddingVertical: spacing.sectionY * 1.5 },
  });
