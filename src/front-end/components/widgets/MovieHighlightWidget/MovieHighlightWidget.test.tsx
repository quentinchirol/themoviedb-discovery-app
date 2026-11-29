// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import MovieHighlightWidget, {
  type MovieHighlightWidgetProps,
} from './MovieHighlightWidget';

afterEach(cleanup);

const baseProps: MovieHighlightWidgetProps = {
  title: 'Film le plus populaire',
  subtitle: 'Indice TMDB',
  status: 'ready',
  movie: { title: 'Dune', releaseYear: 2021, posterPath: '/dune.jpg' },
  metric: '1 036,49',
  metricLabel: 'Popularité',
  unknownMetricMessage: 'Popularité inconnue',
  emptyMessage: 'Aucun film',
};

describe('MovieHighlightWidget', () => {
  it('renders the subtitle and an indicator without unit', () => {
    render(<MovieHighlightWidget {...baseProps} />);

    expect(screen.getByText('Indice TMDB')).toBeTruthy();
    expect(
      screen.getByRole('article', { name: 'Film le plus populaire' })
        .textContent,
    ).toContain('Popularité : 1 036,49');
  });

  it('replaces a poster that fails to load with an explicit fallback', () => {
    render(<MovieHighlightWidget {...baseProps} />);

    fireEvent.error(screen.getByRole('img', { name: 'Affiche de Dune' }));

    expect(
      screen.getByRole('img', { name: 'Affiche indisponible pour Dune' }),
    ).toBeTruthy();
  });

  it('shows the new poster when the movie changes after a failed load', () => {
    const { rerender } = render(<MovieHighlightWidget {...baseProps} />);
    fireEvent.error(screen.getByRole('img', { name: 'Affiche de Dune' }));

    rerender(
      <MovieHighlightWidget
        {...baseProps}
        movie={{ title: 'Arrival', posterPath: '/arrival.jpg' }}
      />,
    );

    expect(
      screen
        .getByRole('img', { name: 'Affiche de Arrival' })
        .getAttribute('src'),
    ).toBe('https://image.tmdb.org/t/p/w185/arrival.jpg');
    expect(screen.getByText('Année inconnue')).toBeTruthy();
  });

  it('shows the unknown indicator message when no metric is provided', () => {
    render(<MovieHighlightWidget {...baseProps} metric={undefined} />);

    expect(screen.getByText('Popularité inconnue')).toBeTruthy();
  });
});
