import WidgetFrame, { type WidgetStatus } from '../WidgetFrame/WidgetFrame';
import './StatWidget.css';

export type { WidgetStatus };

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
  /** Displays the value as text (a name) rather than a large number. */
  textValue?: boolean;
  /** Optional secondary line displayed under the value, such as a count. */
  detail?: string;
  /** Message displayed when the data is ready but no value is known. */
  emptyMessage: string;
  /** Message displayed in the error state. */
  errorMessage?: string;
}

/** Generic dashboard widget displaying a single value and its unit. */
export default function StatWidget({
  title,
  subtitle,
  status,
  value,
  unit,
  detail,
  textValue = false,
  emptyMessage,
  errorMessage,
}: StatWidgetProps) {
  return (
    <WidgetFrame
      title={title}
      subtitle={subtitle}
      status={status}
      hasData={value !== null && value !== undefined}
      emptyMessage={emptyMessage}
      errorMessage={errorMessage}
    >
      <p className="stat-widget-value">
        <span
          className={`stat-widget-number${textValue ? ' stat-widget-text' : ''}`}
        >
          {value}
        </span>
        {unit && <span className="stat-widget-unit"> {unit}</span>}
      </p>
      {detail && <p className="stat-widget-detail">{detail}</p>}
    </WidgetFrame>
  );
}
