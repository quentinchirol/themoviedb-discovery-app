import { useId } from 'react';
import './StatWidget.css';

/** Loading state of a dashboard widget's data. */
export type WidgetStatus = 'loading' | 'error' | 'ready';

export interface StatWidgetProps {
  /** Widget label, displayed as its heading. */
  title: string;
  /** Optional short description displayed under the label. */
  subtitle?: string;
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /** Formatted value to display; `null` or absent means no data is known. */
  value?: string | null;
  /** Unit displayed after the value, for example `films` or `min`. */
  unit?: string;
  /** Message displayed when the data is ready but no value is known. */
  emptyMessage: string;
  /** Message displayed in the error state. */
  errorMessage?: string;
}

const DEFAULT_ERROR_MESSAGE = 'Impossible de charger les données.';

/** Generic dashboard widget displaying a single value and its unit. */
export default function StatWidget({
  title,
  subtitle,
  status,
  value,
  unit,
  emptyMessage,
  errorMessage = DEFAULT_ERROR_MESSAGE,
}: StatWidgetProps) {
  const titleId = useId();

  return (
    <article
      className="stat-widget"
      aria-labelledby={titleId}
      aria-busy={status === 'loading'}
    >
      <h3 id={titleId} className="stat-widget-title">
        {title}
      </h3>
      {subtitle && <p className="stat-widget-subtitle">{subtitle}</p>}
      {renderContent()}
    </article>
  );

  function renderContent() {
    if (status === 'loading') {
      return (
        <p className="stat-widget-message" role="status">
          Chargement…
        </p>
      );
    }
    if (status === 'error') {
      return (
        <p className="stat-widget-message stat-widget-error" role="alert">
          {errorMessage}
        </p>
      );
    }
    if (value === null || value === undefined) {
      return <p className="stat-widget-message">{emptyMessage}</p>;
    }
    return (
      <p className="stat-widget-value">
        <span className="stat-widget-number">{value}</span>
        {unit && <span className="stat-widget-unit"> {unit}</span>}
      </p>
    );
  }
}
