import { formatRating, RATING_SCALE } from '../rating';
import StatWidget, { type WidgetStatus } from '../StatWidget/StatWidget';

export interface BestRatedGenreWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /**
   * Name of the genre with the best simple average rating; `null` or absent
   * when no genre is known.
   */
  genreName?: string | null;
  /**
   * Simple (unweighted) average rating of this genre, between 0 and 10,
   * computed upstream on its valid ratings; `null` or absent when the genre
   * has no valid rating.
   */
  averageRating?: number | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

/** Dashboard widget displaying the genre with the best simple average rating. */
export default function BestRatedGenreWidget({
  status,
  genreName,
  averageRating,
  errorMessage,
}: BestRatedGenreWidgetProps) {
  const name = genreName?.trim() || null;
  const rating = formatRating(averageRating);

  return (
    <StatWidget
      title="Meilleure note"
      subtitle="Genre le mieux noté (moyenne simple)"
      status={status}
      value={name}
      textValue
      detail={rating ? `${rating} ${RATING_SCALE}` : 'Aucune note valide'}
      emptyMessage="Aucun genre noté"
      errorMessage={errorMessage}
    />
  );
}
