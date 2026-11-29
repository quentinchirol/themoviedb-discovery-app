import MovieHighlightWidget, {
  type HighlightedMovie,
} from '../MovieHighlightWidget/MovieHighlightWidget';
import { formatRoi, ROI_UNIT } from '../roi';
import type { WidgetStatus } from '../WidgetFrame/WidgetFrame';

/** Movie with the best return on investment, selected beforehand. */
export interface ProfitableMovie extends HighlightedMovie {
  /**
   * ROI in percent, computed upstream with the rule documented in `roi.ts`;
   * `null` or absent when unknown.
   */
  roi?: number | null;
}

export interface MostProfitableMovieWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /** Most profitable movie; `null` or absent when no movie is eligible. */
  movie?: ProfitableMovie | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

/** Dashboard card displaying the movie with the best return on investment. */
export default function MostProfitableMovieWidget({
  status,
  movie,
  errorMessage,
}: MostProfitableMovieWidgetProps) {
  return (
    <MovieHighlightWidget
      title="Film le plus rentable"
      subtitle="Meilleur retour sur investissement"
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
