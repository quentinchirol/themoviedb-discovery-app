import { formatMovieCount } from '../movie-count';
import StatWidget, { type WidgetStatus } from '../StatWidget/StatWidget';

export interface DominantGenreWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /** Name of the most frequent genre; `null` or absent when none is known. */
  genreName?: string | null;
  /**
   * Number of movies of this genre, computed upstream (a multi-genre movie
   * counts once for each of its genres); `null` or absent when unknown.
   */
  movieCount?: number | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

/** Dashboard widget displaying the most frequent genre and its movie count. */
export default function DominantGenreWidget({
  status,
  genreName,
  movieCount,
  errorMessage,
}: DominantGenreWidgetProps) {
  const name = genreName?.trim() || null;

  return (
    <StatWidget
      title="Genre dominant"
      subtitle="Genre le plus présent"
      status={status}
      value={name}
      textValue
      detail={formatMovieCount(movieCount)}
      emptyMessage="Aucun genre connu"
      errorMessage={errorMessage}
    />
  );
}
