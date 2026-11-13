/** Lo mínimo de un contrato para saber si falta tu reseña */
type ReviewableContract = {
  tenant_id: string;
  /** Lo fija la base al terminar el contrato; null si sigue activo */
  review_deadline: string | null;
  property: { owner_id: string } | null;
  /** Autores visibles: RLS siempre deja ver la propia */
  reviews: { author_id: string }[];
};

/** Si el plazo para reseñar sigue abierto */
export function isReviewWindowOpen(deadline: string | null) {
  return deadline !== null && Date.now() < new Date(deadline).getTime();
}

/**
 * Si `userId` todavía puede reseñar el contrato: es el inquilino o el dueño
 * (los gestores no reseñan), no envió la suya y el plazo sigue abierto.
 */
export function isReviewPending(contract: ReviewableContract, userId: string | undefined) {
  if (!userId) return false;
  const isParty = contract.tenant_id === userId || contract.property?.owner_id === userId;
  return (
    isParty &&
    !contract.reviews.some((review) => review.author_id === userId) &&
    isReviewWindowOpen(contract.review_deadline)
  );
}
