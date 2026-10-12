import { useState } from 'react';

import { translateError } from '@/lib/errors';

import { submitReview, type NewReview } from '../api';

export function useSubmitReview(onDone: () => void) {
  const [error, setError] = useState<string | null>(null);

  async function submit(review: NewReview) {
    setError(null);
    try {
      await submitReview(review);
      onDone();
    } catch (reason) {
      setError(translateError(reason));
    }
  }

  return { submit, error };
}
