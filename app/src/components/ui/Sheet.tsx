import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useKeyboardHeight } from '@/lib/useKeyboardHeight';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { IconX } from './icons';
import { Text } from './Text';

type SheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

const OPEN_MS = 260;
const CLOSE_MS = 200;
/** Recorrido de la hoja al entrar y salir; basta con que quede fuera de la pantalla */
const TRAVEL = 800;

/**
 * Hoja inferior para modales de formulario y listas de opciones (tokens sheetModal).
 * El fondo oscuro aparece con un fundido y la hoja se desliza desde abajo, cada
 * uno por su lado: con la animación 'slide' del Modal, el fondo subía junto con la hoja.
 * Al cerrarse sigue montada hasta que termina de salir.
 */
export function Sheet({ visible, title, onClose, children }: SheetProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);

  // Al abrirse se monta en el mismo render; al cerrarse, cuando termina de salir
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      progress.value = withTiming(1, { duration: OPEN_MS, easing: Easing.out(Easing.cubic) });
    } else {
      progress.value = withTiming(0, { duration: CLOSE_MS, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) scheduleOnRN(setMounted, false);
      });
    }
  }, [visible, progress]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - progress.value) * TRAVEL }] }));

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.fill}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable style={styles.fill} onPress={onClose} accessibilityElementsHidden />
        </Animated.View>
        {/* Con el teclado abierto, la hoja sube sobre él; si no, respeta la barra del sistema */}
        <Animated.View style={[styles.sheet, { paddingBottom: (keyboard > 0 ? keyboard : insets.bottom) + 16 }, sheetStyle]}>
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
        </Animated.View>
      </View>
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
