import { formatMovieCount } from '../movie-count';
import StatWidget, { type WidgetStatus } from '../StatWidget/StatWidget';

export interface TopCountryWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /**
   * Name of the most represented production country; `null` or absent when
   * no production country is known.
   */
  countryName?: string | null;
  /**
   * Number of movies produced by this country, computed beforehand (a
   * co-production counts once for each of its countries); `null` or absent
   * when unknown.
   */
  movieCount?: number | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

/** Dashboard widget displaying the most represented production country. */
export default function TopCountryWidget({
  status,
  countryName,
  movieCount,
  errorMessage,
}: TopCountryWidgetProps) {
  const name = countryName?.trim() || null;

  return (
    <StatWidget
      title="Pays le plus représenté"
      subtitle="Pays de production"
      status={status}
      value={name}
      textValue
      detail={formatMovieCount(movieCount)}
      emptyMessage="Aucun pays de production connu"
      errorMessage={errorMessage}
    />
  );
}
