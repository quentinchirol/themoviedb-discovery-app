import { useId, type ReactNode } from 'react';
import '../StatWidget/StatWidget.css';

/** Loading state of a dashboard widget's data. */
export type WidgetStatus = 'loading' | 'error' | 'ready';

export interface WidgetFrameProps {
  /** Widget label, displayed as its heading. */
  title: string;
  /** Optional short description displayed under the label. */
  subtitle?: string;
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /** Whether data is available once ready; otherwise `emptyMessage` is shown. */
  hasData: boolean;
  /** Message displayed when the data is ready but empty. */
  emptyMessage: string;
  /** Message displayed in the error state. */
  errorMessage?: string;
  /** Content displayed when the data is ready and available. */
  children: ReactNode;
}

const DEFAULT_ERROR_MESSAGE = 'Impossible de charger les données.';

/** Shared frame of dashboard widgets: heading, loading, error and empty states. */
export default function WidgetFrame({
  title,
  subtitle,
  status,
  hasData,
  emptyMessage,
  errorMessage = DEFAULT_ERROR_MESSAGE,
  children,
}: WidgetFrameProps) {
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
    if (!hasData) {
      return <p className="stat-widget-message">{emptyMessage}</p>;
    }
    return children;
  }
}
