import MovieHighlightWidget, {
  type HighlightedMovie,
} from '../MovieHighlightWidget/MovieHighlightWidget';
import type { WidgetStatus } from '../WidgetFrame/WidgetFrame';

/** Most popular movie, selected beforehand. */
export interface MostPopularMovie extends HighlightedMovie {
  /**
   * TMDB popularity index (not a rating out of 10, nor a vote count);
   * `null` or absent when unknown.
   */
  popularity?: number | null;
}

export interface MostPopularMovieWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /** Most popular movie; `null` or absent when no movie is available. */
  movie?: MostPopularMovie | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

const popularityFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatPopularity(popularity: number | null | undefined) {
  if (
    typeof popularity !== 'number' ||
    !Number.isFinite(popularity) ||
    popularity < 0
  ) {
    return null;
  }
  return popularityFormatter.format(popularity);
}

/** Dashboard card displaying the most popular movie. */
export default function MostPopularMovieWidget({
  status,
  movie,
  errorMessage,
}: MostPopularMovieWidgetProps) {
  return (
    <MovieHighlightWidget
      title="Film le plus populaire"
      subtitle="Indice de popularité TMDB"
      status={status}
      movie={movie}
      metric={formatPopularity(movie?.popularity)}
      metricUnit="popularité"
      metricLabel="Indice de popularité"
      unknownMetricMessage="Popularité inconnue"
      emptyMessage="Aucun film disponible"
      errorMessage={errorMessage}
    />
  );
}
