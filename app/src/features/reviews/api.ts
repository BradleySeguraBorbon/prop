import { supabase } from '@/lib/supabase';

/**
 * Lo que necesita la pantalla de reseñas: el contrato con la propiedad, el dueño y el
 * inquilino; las reseñas que RLS deja ver (la propia siempre; la de la otra parte, solo
 * cuando ya se reveló) y si la otra parte ya envió la suya, sin ver su contenido.
 */
export async function fetchReviewContext(contractId: string) {
  const { data: contract, error } = await supabase
    .from('contracts')
    .select(
      `id, status, tenant_id, ended_at, review_deadline,
      property:properties(id, title, owner_id, owner:users(name, last_name)),
      tenant:users(name, last_name)`,
    )
    .eq('id', contractId)
    .maybeSingle();

  if (error) throw error;
  if (!contract || !contract.property) return null;

  const [reviews, counterpartReviewed] = await Promise.all([
    supabase.from('reviews').select('id, author_id, rating, comment, created_at').eq('contract_id', contractId),
    supabase.rpc('has_counterpart_reviewed', { p_contract_id: contractId }),
  ]);

  if (reviews.error) throw reviews.error;
  if (counterpartReviewed.error) throw counterpartReviewed.error;

  return {
    contract: { ...contract, property: contract.property },
    reviews: reviews.data,
    counterpartReviewed: counterpartReviewed.data,
  };
}

export type ReviewContext = NonNullable<Awaited<ReturnType<typeof fetchReviewContext>>>;
export type Review = ReviewContext['reviews'][number];

export type NewReview = {
  contractId: string;
  authorId: string;
  recipientId: string;
  rating: number;
  comment: string | null;
};

/** Una sola vez por contrato: la base no deja editarla ni borrarla */
export async function submitReview({ contractId, authorId, recipientId, rating, comment }: NewReview) {
  const { error } = await supabase.from('reviews').insert({
    contract_id: contractId,
    author_id: authorId,
    recipient_id: recipientId,
    rating,
    comment,
  });
  if (error) throw error;
}
