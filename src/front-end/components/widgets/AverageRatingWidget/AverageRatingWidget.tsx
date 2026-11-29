import StatWidget, { type WidgetStatus } from '../StatWidget/StatWidget';

export interface AverageRatingWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /**
   * Simple (unweighted) average of the movie ratings, between 0 and 10,
   * computed beforehand on the whole catalogue; `null` or absent when no
   * rating is known. A value of `0` is a valid rating.
   */
  averageRating?: number | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

const ratingFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Dashboard widget displaying the simple average rating of the movies. */
export default function AverageRatingWidget({
  status,
  averageRating,
  errorMessage,
}: AverageRatingWidgetProps) {
  const hasValue =
    typeof averageRating === 'number' &&
    Number.isFinite(averageRating) &&
    averageRating >= 0 &&
    averageRating <= 10;

  return (
    <StatWidget
      title="Note moyenne"
      subtitle="Moyenne simple, non pondérée"
      status={status}
      value={hasValue ? ratingFormatter.format(averageRating) : null}
      unit="/ 10"
      emptyMessage="Aucune note disponible"
      errorMessage={errorMessage}
    />
  );
}
