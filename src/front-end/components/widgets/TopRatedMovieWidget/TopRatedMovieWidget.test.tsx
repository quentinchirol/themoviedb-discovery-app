// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import TopRatedMovieWidget from './TopRatedMovieWidget';
import * as stories from './TopRatedMovieWidget.stories';

const {
  Nominal,
  MissingPoster,
  NoRatedMovie,
  Loading,
  Error: ErrorStory,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Film le mieux noté' }).textContent ??
    ''
  );
}

describe('TopRatedMovieWidget stories', () => {
  it('renders the poster, title, year and 9,1 / 10 rating', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: accessible poster and movie information are displayed.
    expect(
      screen.getByRole('heading', { level: 3, name: 'Film le mieux noté' }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole('img', { name: 'Affiche de Le Voyage de Chihiro' })
        .getAttribute('src'),
    ).toBe('https://image.tmdb.org/t/p/w185/12TAqK0AUgdcYE9ZYZ9r7ASbH5Q.jpg');
    expect(screen.getByText('Le Voyage de Chihiro')).toBeTruthy();
    expect(screen.getByText('2001')).toBeTruthy();
    expect(widgetText()).toContain('Note : 9,1 / 10');
  });

  it('uses an explicit poster replacement, a long title and an unknown year', () => {
    render(<MissingPoster />);

    expect(
      screen.getByRole('img', {
        name: /^Affiche indisponible pour Un titre de film particulièrement long/,
      }).textContent,
    ).toBe('Affiche indisponible');
    expect(screen.getByText('Année inconnue')).toBeTruthy();
    expect(widgetText()).toContain('9,1 / 10');
  });

  it('shows a message when no movie is rated', () => {
    render(<NoRatedMovie />);

    expect(widgetText()).toContain('Aucun film noté');
    expect(screen.queryByRole('img')).toBeNull();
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

describe('TopRatedMovieWidget', () => {
  it.each([
    [8, '8,0 / 10'],
    [0, '0,0 / 10'],
    [10, '10,0 / 10'],
  ])('formats the rating %s with one decimal', (rating, expected) => {
    render(
      <TopRatedMovieWidget
        status="ready"
        movie={{ title: 'Film', releaseYear: 2020, rating }}
      />,
    );

    expect(widgetText()).toContain(expected);
  });

  it.each([undefined, null, -1, 11, Number.NaN])(
    'displays an unknown rating instead of zero for %s',
    (rating) => {
      render(
        <TopRatedMovieWidget
          status="ready"
          movie={{ title: 'Film', releaseYear: 2020, rating }}
        />,
      );

      expect(widgetText()).toContain('Note inconnue');
      expect(widgetText()).not.toContain('/ 10');
    },
  );

  it('displays a custom error message', () => {
    render(
      <TopRatedMovieWidget status="error" errorMessage="Notes indisponibles" />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Notes indisponibles');
  });
});
