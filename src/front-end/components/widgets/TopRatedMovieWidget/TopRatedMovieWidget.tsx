import MovieHighlightWidget, {
  type HighlightedMovie,
} from '../MovieHighlightWidget/MovieHighlightWidget';
import type { WidgetStatus } from '../WidgetFrame/WidgetFrame';

/** Best rated movie, selected beforehand. */
export interface TopRatedMovie extends HighlightedMovie {
  /** Rating between 0 and 10; `null` or absent when unknown. */
  rating?: number | null;
}

export interface TopRatedMovieWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /** Best rated movie; `null` or absent when no movie is rated. */
  movie?: TopRatedMovie | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

const ratingFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatRating(rating: number | null | undefined): string | null {
  if (
    typeof rating !== 'number' ||
    !Number.isFinite(rating) ||
    rating < 0 ||
    rating > 10
  ) {
    return null;
  }
  return ratingFormatter.format(rating);
}

/** Dashboard card displaying the best rated movie. */
export default function TopRatedMovieWidget({
  status,
  movie,
  errorMessage,
}: TopRatedMovieWidgetProps) {
  return (
    <MovieHighlightWidget
      title="Film le mieux noté"
      status={status}
      movie={movie}
      metric={formatRating(movie?.rating)}
      metricUnit="/ 10"
      metricLabel="Note"
      unknownMetricMessage="Note inconnue"
      emptyMessage="Aucun film noté"
      errorMessage={errorMessage}
    />
  );
}
