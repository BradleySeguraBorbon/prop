import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { IconStar, IconStarFilled } from './icons';

const MAX = 5;
const STARS = Array.from({ length: MAX }, (_, index) => index + 1);

type StarRatingProps = {
  /** Calificación de 1 a 5; 0 es "sin elegir" */
  value: number;
  /** Con ella, cada estrella es un botón; sin ella, solo se muestra */
  onChange?: (value: number) => void;
  size?: number;
};

/**
 * Estrellas de reseña (mockup prop_resenas): llenas en el color de rating y
 * vacías con el borde del tema. Son vectoriales, como piden los tokens para
 * los íconos que deben leerse siempre.
 */
export function StarRating({ value, onChange, size = 22 }: StarRatingProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const star = (position: number) =>
    position <= value ? (
      <IconStarFilled size={size} color={colors.semantic.rating} />
    ) : (
      <IconStar size={size} color={colors.border.default} strokeWidth={1.6} />
    );

  if (!onChange) {
    return (
      <View accessible accessibilityLabel={t('rating.label', { value, max: MAX })} style={styles.row}>
        {STARS.map((position) => (
          <View key={position}>{star(position)}</View>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.row}>
      {STARS.map((position) => (
        <Pressable
          key={position}
          accessibilityRole="button"
          accessibilityLabel={t('rating.star', { count: position })}
          accessibilityState={{ selected: position === value }}
          hitSlop={2}
          onPress={() => onChange(position)}
        >
          {star(position)}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4 },
});
