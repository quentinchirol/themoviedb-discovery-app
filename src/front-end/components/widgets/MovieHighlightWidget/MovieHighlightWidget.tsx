import { useState } from 'react';
import WidgetFrame, { type WidgetStatus } from '../WidgetFrame/WidgetFrame';
import './MovieHighlightWidget.css';

const POSTER_BASE_URL = 'https://image.tmdb.org/t/p/w185';

/** Movie highlighted by a dashboard card. */
export interface HighlightedMovie {
  /** Movie title. */
  title: string;
  /** Release year; `null` or absent when unknown. */
  releaseYear?: number | null;
  /** TMDB poster path (for example `/abc.jpg`); `null` or absent when none. */
  posterPath?: string | null;
}

export interface MovieHighlightWidgetProps {
  /** Card label, displayed as its heading. */
  title: string;
  /** Optional short description displayed under the label. */
  subtitle?: string;
  /** Data state: loading, error or ready to display. */
  status: WidgetStatus;
  /** Highlighted movie; `null` or absent when no movie is eligible. */
  movie?: HighlightedMovie | null;
  /** Formatted indicator value; `null` or absent when unknown. */
  metric?: string | null;
  /** Unit or scale displayed after the indicator, for example `/ 10`. */
  metricUnit?: string;
  /** Accessible name of the indicator, for example `Note`. */
  metricLabel: string;
  /** Message displayed instead of the indicator when it is unknown. */
  unknownMetricMessage: string;
  /** Message displayed when the data is ready but no movie is eligible. */
  emptyMessage: string;
  /** Message displayed in the error state. */
  errorMessage?: string;
}

function Poster({ movie }: { movie: HighlightedMovie }) {
  const src = movie.posterPath ? `${POSTER_BASE_URL}${movie.posterPath}` : null;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && src !== failedSrc) {
    return (
      <img
        className="movie-highlight-poster"
        src={src}
        alt={`Affiche de ${movie.title}`}
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <div
      className="movie-highlight-poster movie-highlight-poster-fallback"
      role="img"
      aria-label={`Affiche indisponible pour ${movie.title}`}
    >
      Affiche indisponible
    </div>
  );
}

/** Dashboard card highlighting a movie with its poster and an indicator. */
export default function MovieHighlightWidget({
  title,
  subtitle,
  status,
  movie,
  metric,
  metricUnit,
  metricLabel,
  unknownMetricMessage,
  emptyMessage,
  errorMessage,
}: MovieHighlightWidgetProps) {
  return (
    <WidgetFrame
      title={title}
      subtitle={subtitle}
      status={status}
      hasData={Boolean(movie)}
      emptyMessage={emptyMessage}
      errorMessage={errorMessage}
    >
      {movie && (
        <div className="movie-highlight">
          <Poster key={movie.posterPath ?? ''} movie={movie} />
          <div className="movie-highlight-info">
            <p className="movie-highlight-title">{movie.title}</p>
            <p className="movie-highlight-year">
              {typeof movie.releaseYear === 'number'
                ? movie.releaseYear
                : 'Année inconnue'}
            </p>
            <p className="movie-highlight-metric">
              <span className="visually-hidden">{metricLabel} : </span>
              {metric === null || metric === undefined ? (
                <span className="movie-highlight-unknown">
                  {unknownMetricMessage}
                </span>
              ) : (
                <>
                  <span className="movie-highlight-value">{metric}</span>
                  {metricUnit && (
                    <span className="stat-widget-unit"> {metricUnit}</span>
                  )}
                </>
              )}
            </p>
          </div>
        </div>
      )}
    </WidgetFrame>
  );
}
