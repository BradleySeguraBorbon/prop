import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { IconHome } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { PropertyImage } from './PropertyImage';

type PhotoCarouselProps = {
  photos: string[];
  /** Etiquetas sobre la foto, arriba a la izquierda (ej. estado, destacada) */
  overlay?: ReactNode;
};

// Galería deslizable a todo el ancho, con puntos de posición
export function PhotoCarousel({ photos, overlay }: PhotoCarouselProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);

  return (
    <View style={styles.container}>
      {photos.length > 0 ? (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / width))}
        >
          {photos.map((url) => (
            <PropertyImage key={url} url={url} style={{ width, height: '100%' }} />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <IconHome size={44} color={colors.brand[500]} />
        </View>
      )}
      {overlay ? <View style={styles.overlay}>{overlay}</View> : null}
      {photos.length > 1 ? (
        <View style={styles.dots}>
          {photos.map((url, position) => (
            <View key={url} style={[styles.dot, position === index && styles.activeDot]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { height: 240, backgroundColor: colors.brand[50] },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    overlay: { position: 'absolute', top: 12, left: 16, flexDirection: 'row', gap: 6 },
    dots: { position: 'absolute', bottom: 12, right: 16, flexDirection: 'row', gap: 5 },
    dot: { width: 7, height: 7, borderRadius: radii.pill, backgroundColor: colors.brand[100] },
    activeDot: { backgroundColor: colors.brand[500] },
  });
