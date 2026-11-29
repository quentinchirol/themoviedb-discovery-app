import StatWidget, { type WidgetStatus } from '../StatWidget/StatWidget';

export interface GenresCountWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /**
   * Number of distinct genres represented in the catalogue, computed
   * upstream (not the number of movie-genre associations); `0` is a valid
   * value, `null` or absent means unknown.
   */
  genreCount?: number | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

const numberFormatter = new Intl.NumberFormat('fr-FR');

/** Dashboard widget displaying how many distinct genres are represented. */
export default function GenresCountWidget({
  status,
  genreCount,
  errorMessage,
}: GenresCountWidgetProps) {
  const hasCount =
    typeof genreCount === 'number' &&
    Number.isInteger(genreCount) &&
    genreCount >= 0;

  return (
    <StatWidget
      title="Genres représentés"
      subtitle="Diversité du catalogue"
      status={status}
      value={hasCount ? numberFormatter.format(genreCount) : null}
      unit={hasCount && genreCount < 2 ? 'genre' : 'genres'}
      emptyMessage="Nombre de genres inconnu"
      errorMessage={errorMessage}
    />
  );
}
