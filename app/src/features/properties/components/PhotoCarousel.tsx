import { useState, type ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { IconHome } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { PropertyImage } from './PropertyImage';

type PhotoCarouselProps = {
  photos: string[];
  /** Etiquetas sobre la foto, arriba a la izquierda (ej. estado, destacada) */
  overlay?: ReactNode;
};

/** Desplazamiento lateral que activa el deslizamiento, y el vertical que lo cede al scroll de la pantalla */
const ACTIVATE_X = 8;
const FAIL_Y = 14;
/** Para pasar de foto: un cuarto del ancho, o un gesto rápido */
const SWIPE_RATIO = 0.25;
const SWIPE_VELOCITY = 500;
const SETTLE_MS = 220;

/**
 * Galería deslizable a todo el ancho, con puntos de posición. Es un gesto propio y no un
 * ScrollView horizontal: dentro del scroll vertical de la pantalla, el ScrollView competía
 * por cada gesto y costaba pasar las fotos (QA-13). Aquí un poco de movimiento lateral ya
 * toma el gesto, y si es vertical se cede a la pantalla.
 */
export function PhotoCarousel({ photos, overlay }: PhotoCarouselProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const position = useSharedValue(0);
  const offset = useSharedValue(0);
  const last = photos.length - 1;

  const pan = Gesture.Pan()
    .enabled(photos.length > 1)
    .activeOffsetX([-ACTIVATE_X, ACTIVATE_X])
    .failOffsetY([-FAIL_Y, FAIL_Y])
    .onUpdate((event) => {
      // En los extremos, el arrastre se frena para indicar que no hay más fotos
      const atEdge = (position.value === 0 && event.translationX > 0) || (position.value === last && event.translationX < 0);
      offset.value = atEdge ? event.translationX / 3 : event.translationX;
    })
    .onEnd((event) => {
      let next = position.value;
      if (event.translationX < -width * SWIPE_RATIO || event.velocityX < -SWIPE_VELOCITY) next += 1;
      if (event.translationX > width * SWIPE_RATIO || event.velocityX > SWIPE_VELOCITY) next -= 1;
      next = Math.min(Math.max(next, 0), last);
      // La posición salta a la foto elegida y el arrastre se compensa para que no se note el
      // salto; luego la animación lleva ese resto a cero
      offset.value = offset.value + (next - position.value) * width;
      position.value = next;
      offset.value = withTiming(0, { duration: SETTLE_MS });
      scheduleOnRN(setIndex, next);
    });

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -position.value * width + offset.value }],
  }));

  return (
    <View style={styles.container}>
      {photos.length > 0 ? (
        <GestureDetector gesture={pan}>
          <Animated.View style={[styles.row, { width: width * photos.length }, rowStyle]}>
            {photos.map((url) => (
              <PropertyImage key={url} url={url} style={{ width, height: '100%' }} />
            ))}
          </Animated.View>
        </GestureDetector>
      ) : (
        <View style={styles.empty}>
          <IconHome size={44} color={colors.brand[500]} />
        </View>
      )}
      {overlay ? <View style={styles.overlay}>{overlay}</View> : null}
      {photos.length > 1 ? (
        <View style={styles.dots}>
          {photos.map((url, dot) => (
            <View key={url} style={[styles.dot, dot === index && styles.activeDot]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { height: 240, overflow: 'hidden', backgroundColor: colors.brand[50] },
    row: { flexDirection: 'row', height: '100%' },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    overlay: { position: 'absolute', top: 12, left: 16, flexDirection: 'row', gap: 6 },
    dots: { position: 'absolute', bottom: 12, right: 16, flexDirection: 'row', gap: 5 },
    dot: { width: 7, height: 7, borderRadius: radii.pill, backgroundColor: colors.brand[100] },
    activeDot: { backgroundColor: colors.brand[500] },
  });
