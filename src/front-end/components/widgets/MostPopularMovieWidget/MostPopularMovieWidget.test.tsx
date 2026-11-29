// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import MostPopularMovieWidget from './MostPopularMovieWidget';
import * as stories from './MostPopularMovieWidget.stories';

const {
  Nominal,
  MissingPoster,
  UnknownPopularity,
  Loading,
  Error: ErrorStory,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Film le plus populaire' })
      .textContent ?? ''
  );
}

describe('MostPopularMovieWidget stories', () => {
  it('renders the poster, title, year and 1 036,49 popularité', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: movie information and the labelled popularity index.
    expect(
      screen.getByRole('heading', { level: 3, name: 'Film le plus populaire' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('img', { name: 'Affiche de Deadpool & Wolverine' }),
    ).toBeTruthy();
    expect(screen.getByText('Deadpool & Wolverine')).toBeTruthy();
    expect(screen.getByText('2024')).toBeTruthy();
    expect(widgetText()).toMatch(/Indice de popularité : 1\s036,49 popularité/);
  });

  it('does not present the popularity as a rating or a vote count', () => {
    render(<Nominal />);

    expect(widgetText()).toContain('Indice de popularité TMDB');
    expect(widgetText()).not.toContain('/ 10');
    expect(widgetText()).not.toMatch(/vote/i);
  });

  it('uses the poster replacement and keeps a long title', () => {
    render(<MissingPoster />);

    expect(
      screen.getByRole('img', {
        name: /^Affiche indisponible pour Un titre de film particulièrement long/,
      }),
    ).toBeTruthy();
    expect(widgetText()).toMatch(/1\s036,49 popularité/);
  });

  it('shows an unknown popularity instead of zero', () => {
    render(<UnknownPopularity />);

    expect(widgetText()).toContain('Popularité inconnue');
    expect(widgetText()).not.toMatch(/\d,\d{2}/);
  });

  it('announces the loading and error states', () => {
    render(<Loading />);
    expect(screen.getByRole('status').textContent).toBe('Chargement…');
    cleanup();

    render(<ErrorStory />);
    expect(screen.getByRole('alert').textContent).toBe(
      'Impossible de charger les données.',
    );
  });
});

describe('MostPopularMovieWidget', () => {
  it.each([
    [0, '0,00 popularité'],
    [12.3456, '12,35 popularité'],
  ])('formats the popularity %s with two decimals', (popularity, expected) => {
    render(
      <MostPopularMovieWidget
        status="ready"
        movie={{ title: 'Film', popularity }}
      />,
    );

    expect(widgetText()).toContain(expected);
  });

  it.each([undefined, -1, Number.NaN])(
    'treats %s as an unknown popularity',
    (popularity) => {
      render(
        <MostPopularMovieWidget
          status="ready"
          movie={{ title: 'Film', popularity }}
        />,
      );

      expect(widgetText()).toContain('Popularité inconnue');
    },
  );

  it('shows a message when no movie is available', () => {
    render(<MostPopularMovieWidget status="ready" movie={null} />);

    expect(widgetText()).toContain('Aucun film disponible');
  });

  it('displays a custom error message', () => {
    render(
      <MostPopularMovieWidget
        status="error"
        errorMessage="Popularité indisponible"
      />,
    );

    expect(screen.getByRole('alert').textContent).toBe(
      'Popularité indisponible',
    );
  });
});
