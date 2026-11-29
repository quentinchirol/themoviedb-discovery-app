import MovieHighlightWidget, {
  type HighlightedMovie,
} from '../MovieHighlightWidget/MovieHighlightWidget';
import { formatRoi, ROI_UNIT } from '../roi';
import type { WidgetStatus } from '../WidgetFrame/WidgetFrame';

/** Movie with the lowest return on investment, selected beforehand. */
export interface UnprofitableMovie extends HighlightedMovie {
  /**
   * ROI in percent, possibly negative, computed upstream with the same rule
   * as the most profitable movie (see `roi.ts`); `null` or absent when unknown.
   */
  roi?: number | null;
}

export interface LeastProfitableMovieWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /** Least profitable movie; `null` or absent when no movie is eligible. */
  movie?: UnprofitableMovie | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

/** Dashboard card displaying the movie with the lowest return on investment. */
export default function LeastProfitableMovieWidget({
  status,
  movie,
  errorMessage,
}: LeastProfitableMovieWidgetProps) {
  return (
    <MovieHighlightWidget
      title="Film le moins rentable"
      subtitle="Plus faible retour sur investissement"
      status={status}
      movie={movie}
      metric={formatRoi(movie?.roi)}
      metricUnit={ROI_UNIT}
      metricLabel="Retour sur investissement"
      unknownMetricMessage="ROI inconnu"
      emptyMessage="Aucun film éligible (budget et recettes connus)"
      errorMessage={errorMessage}
    />
  );
}
