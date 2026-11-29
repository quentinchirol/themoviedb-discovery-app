import { formatRating, RATING_SCALE } from '../rating';
import StatWidget, { type WidgetStatus } from '../StatWidget/StatWidget';

export interface WeightedRatedGenreWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /**
   * Name of the genre with the best weighted rating; `null` or absent when
   * no genre is eligible.
   */
  genreName?: string | null;
  /**
   * Weighted rating of this genre, between 0 and 10, computed upstream with
   * the Bayesian average documented in the README:
   * `(v / (v + m)) × R + (m / (v + m)) × C`, where R is the genre's average
   * rating, v its total number of votes, C the catalogue's average rating and
   * m = 1000 votes. Only genres with at least one valid rating are eligible.
   * `null` or absent when unknown. The component never weights the value.
   */
  weightedRating?: number | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

/** Dashboard widget displaying the genre with the best weighted rating. */
export default function WeightedRatedGenreWidget({
  status,
  genreName,
  weightedRating,
  errorMessage,
}: WeightedRatedGenreWidgetProps) {
  const name = genreName?.trim() || null;
  const rating = formatRating(weightedRating);

  return (
    <StatWidget
      title="Meilleure note pondérée"
      subtitle="Genre le mieux noté (moyenne bayésienne)"
      status={status}
      value={name}
      textValue
      detail={rating ? `${rating} ${RATING_SCALE}` : 'Note pondérée inconnue'}
      emptyMessage="Aucun genre éligible"
      errorMessage={errorMessage}
    />
  );
}
