import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, IconClock, StarRating, Text, TextField } from '@/components/ui';
import { useFieldError } from '@/lib/forms';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { Review } from '../api';
import { useSubmitReview } from '../hooks/useSubmitReview';
import { REVIEW_COMMENT_MAX, reviewSchema, type ReviewForm } from '../schemas';
import { isReviewWindowOpen } from '../status';
import { ReviewContent } from './ReviewContent';
import { ReviewNotice } from './ReviewNotice';

type MyReviewCardProps = {
  contractId: string;
  authorId: string;
  recipientId: string;
  counterpartName: string;
  /** La propia, si ya se envió */
  review?: Review;
  /** Hasta cuándo se puede reseñar */
  deadline: string | null;
  onSubmitted: () => void;
};

/**
 * Tu reseña sobre la otra parte (mockup prop_resenas): el formulario mientras el
 * plazo sigue abierto; ya enviada, en solo lectura, porque no se edita.
 */
export function MyReviewCard({ contractId, authorId, recipientId, counterpartName, review, deadline, onSubmitted }: MyReviewCardProps) {
  const { t } = useTranslation('reviews');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const fieldError = useFieldError();
  const { submit, error } = useSubmitReview(onSubmitted);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReviewForm>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: '' },
  });

  if (review) {
    return <ReviewContent review={review} sentLabel={(date) => t('mine.sentOn', { date })} />;
  }

  const deadlineDate = deadline ? format.longDate(new Date(deadline)) : '';

  if (!isReviewWindowOpen(deadline)) {
    return <ReviewNotice icon={IconClock} message={t('mine.closed', { date: deadlineDate })} />;
  }

  const send = handleSubmit((values) =>
    submit({ contractId, authorId, recipientId, rating: values.rating, comment: values.comment || null }),
  );

  return (
    <View style={styles.card}>
      <Text variant="caption" color={colors.text.secondary}>
        {t('mine.question', { name: counterpartName })}
      </Text>

      <Controller
        control={control}
        name="rating"
        render={({ field: { onChange, value } }) => (
          <View style={styles.ratingBlock}>
            <View style={styles.rating}>
              <StarRating value={value} onChange={onChange} size={28} />
              {value > 0 ? (
                <Text variant="bodySmall" weight="semibold">
                  {t('score', { value })}
                </Text>
              ) : null}
            </View>
            {errors.rating ? (
              <Text variant="bodySmall" color={colors.semantic.danger.solid}>
                {fieldError(errors.rating.message)}
              </Text>
            ) : null}
          </View>
        )}
      />

      <Controller
        control={control}
        name="comment"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label={t('mine.comment')}
            hideLabel
            placeholder={t('mine.commentPlaceholder')}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            multiline
            maxLength={REVIEW_COMMENT_MAX}
            error={fieldError(errors.comment?.message, { max: REVIEW_COMMENT_MAX })}
          />
        )}
      />

      {error ? (
        <Text variant="bodySmall" color={colors.semantic.danger.solid}>
          {error}
        </Text>
      ) : null}

      <Button label={t('mine.submit')} loading={isSubmitting} onPress={send} />
      <Text variant="caption" color={colors.text.muted} style={styles.notice}>
        {t('mine.notice', { date: deadlineDate })}
      </Text>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    card: {
      gap: 12,
      padding: 12,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    ratingBlock: { gap: 6 },
    rating: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    notice: { textAlign: 'center' },
  });
