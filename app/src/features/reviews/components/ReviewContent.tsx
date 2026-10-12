import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { StarRating, Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { Review } from '../api';

/**
 * Una reseña ya enviada, en solo lectura: estrellas con su puntaje, el comentario
 * en el recuadro del mockup y cuándo se envió. La usan la propia y la de la otra parte.
 */
export function ReviewContent({ review, sentLabel }: { review: Review; sentLabel: (date: string) => string }) {
  const { t } = useTranslation('reviews');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();

  return (
    <View style={styles.card}>
      <View style={styles.rating}>
        <StarRating value={review.rating} size={20} />
        <Text variant="bodySmall" weight="semibold">
          {t('score', { value: review.rating })}
        </Text>
      </View>
      {review.comment ? (
        <View style={styles.comment}>
          <Text variant="bodySmall">{review.comment}</Text>
        </View>
      ) : null}
      <Text variant="caption" color={colors.text.muted}>
        {sentLabel(format.longDate(new Date(review.created_at)))}
      </Text>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    card: {
      gap: 10,
      padding: 12,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    rating: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    comment: {
      minHeight: 52,
      paddingVertical: 9,
      paddingHorizontal: 10,
      borderRadius: radii.thumbnail,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.app,
    },
  });
