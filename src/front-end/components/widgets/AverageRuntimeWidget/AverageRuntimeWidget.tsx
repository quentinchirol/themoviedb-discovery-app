import StatWidget, { type WidgetStatus } from '../StatWidget/StatWidget';

export interface AverageRuntimeWidgetProps {
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /**
   * Average runtime in minutes, computed beforehand on the movies whose
   * runtime is known; `null` or absent when no runtime is known.
   */
  averageRuntime?: number | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

const minutesFormatter = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 0,
});

/** Dashboard widget displaying the average runtime of the movies. */
export default function AverageRuntimeWidget({
  status,
  averageRuntime,
  errorMessage,
}: AverageRuntimeWidgetProps) {
  const hasValue =
    typeof averageRuntime === 'number' &&
    Number.isFinite(averageRuntime) &&
    averageRuntime > 0;

  return (
    <StatWidget
      title="Durée moyenne"
      subtitle="Films dont la durée est connue"
      status={status}
      value={hasValue ? minutesFormatter.format(averageRuntime) : null}
      unit="min"
      emptyMessage="Aucune durée connue"
      errorMessage={errorMessage}
    />
  );
}
