import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { spacing, useStyles, type Theme } from '@/theme';

type ScreenProps = {
  children: ReactNode;
  /** Contenido desplazable, para formularios o pantallas largas */
  scroll?: boolean;
  style?: ViewStyle;
};

// Contenedor base de pantalla: fondo, márgenes seguros y teclado
export function Screen({ children, scroll = false, style }: ScreenProps) {
  const styles = useStyles(createStyles);

  const content = scroll ? (
    <ScrollView contentContainerStyle={[styles.content, style]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill, style]}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {content}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.surface.app },
    fill: { flex: 1 },
    content: { flexGrow: 1, paddingHorizontal: spacing.screenX * 1.5, paddingVertical: spacing.sectionY },
  });
