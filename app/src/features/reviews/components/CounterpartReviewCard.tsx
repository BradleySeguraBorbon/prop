import { useTranslation } from 'react-i18next';

import { IconHourglass, IconStar } from '@/components/ui';
import { useFormatters } from '@/lib/format';

import type { Review } from '../api';
import { isReviewWindowOpen } from '../status';
import { ReviewContent } from './ReviewContent';
import { ReviewNotice } from './ReviewNotice';

type CounterpartReviewCardProps = {
  counterpartName: string;
  /** Solo llega cuando ya se reveló: RLS la oculta antes */
  review?: Review;
  /** Si la otra parte ya envió la suya, aunque todavía no se vea */
  counterpartReviewed: boolean;
  deadline: string | null;
};

/**
 * La reseña de la otra parte sobre ti (mockup prop_resenas): oculta hasta que ambas
 * partes envían la suya o vence el plazo; luego, en solo lectura.
 */
export function CounterpartReviewCard({ counterpartName, review, counterpartReviewed, deadline }: CounterpartReviewCardProps) {
  const { t } = useTranslation('reviews');
  const format = useFormatters();

  if (review) {
    return <ReviewContent review={review} sentLabel={(date) => t('theirs.sentOn', { date })} />;
  }

  if (!isReviewWindowOpen(deadline)) {
    return <ReviewNotice icon={IconStar} message={t('theirs.none', { name: counterpartName })} />;
  }

  const message = counterpartReviewed
    ? t('theirs.waitingYou', { name: counterpartName })
    : t('theirs.hidden', { date: deadline ? format.longDate(new Date(deadline)) : '' });

  return <ReviewNotice icon={IconHourglass} message={message} />;
}
