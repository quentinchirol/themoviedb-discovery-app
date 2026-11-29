import StatWidget, { type WidgetStatus } from '../StatWidget/StatWidget';

export interface MoviesCountWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /** Number of movies stored in the database; `null` or absent when unknown. */
  count?: number | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

const numberFormatter = new Intl.NumberFormat('fr-FR');

/** Dashboard widget displaying the number of movies in the database. */
export default function MoviesCountWidget({
  status,
  count,
  errorMessage,
}: MoviesCountWidgetProps) {
  const hasCount = typeof count === 'number' && Number.isFinite(count);

  return (
    <StatWidget
      title="Films en base"
      subtitle="Films disponibles pour le tableau de bord"
      status={status}
      value={hasCount ? numberFormatter.format(count) : null}
      unit={hasCount && Math.abs(count) < 2 ? 'film' : 'films'}
      emptyMessage="Nombre de films inconnu"
      errorMessage={errorMessage}
    />
  );
}
