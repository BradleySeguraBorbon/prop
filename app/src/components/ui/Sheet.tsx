import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { IconX } from './icons';
import { Text } from './Text';

type SheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

// Hoja inferior para modales de formulario y listas de opciones (tokens sheetModal)
export function Sheet({ visible, title, onClose, children }: SheetProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityElementsHidden />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text variant="h2" numberOfLines={1} style={styles.title}>
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('actions.close')}
              hitSlop={10}
              onPress={onClose}
              style={styles.close}
            >
              <IconX size={16} color={colors.text.secondary} />
            </Pressable>
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    // La hoja va abajo; el fondo oscuro cubre toda la pantalla detrás, también bajo
    // las esquinas redondeadas (si terminara donde empieza la hoja, se verían rectas)
    fill: { flex: 1, justifyContent: 'flex-end' },
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.sheet.backdrop },
    sheet: {
      maxHeight: '85%',
      paddingHorizontal: 20,
      paddingTop: 10,
      borderTopLeftRadius: radii.screen,
      borderTopRightRadius: radii.screen,
      backgroundColor: colors.surface.app,
      boxShadow: shadows.sheet,
    },
    handle: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.sheet.handle,
      marginBottom: 12,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    title: { flex: 1 },
    close: {
      width: 28,
      height: 28,
      borderRadius: radii.circle,
      backgroundColor: colors.surface.neutralChip,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
