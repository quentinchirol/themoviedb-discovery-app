// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import GenresCountWidget from './GenresCountWidget';
import * as stories from './GenresCountWidget.stories';

const {
  Nominal,
  ZeroGenre,
  UnknownCount,
  Loading,
  Error: ErrorStory,
  Mobile,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Genres représentés' }).textContent ??
    ''
  );
}

describe('GenresCountWidget stories', () => {
  it('renders both labels and 19 genres', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: label, subtitle, count and unit are displayed.
    expect(
      screen.getByRole('heading', { level: 3, name: 'Genres représentés' }),
    ).toBeTruthy();
    expect(screen.getByText('Diversité du catalogue')).toBeTruthy();
    expect(widgetText()).toContain('19 genres');
  });

  it('keeps the labels and count in the narrow mobile story', () => {
    render(<Mobile />);

    expect(screen.getByText('Diversité du catalogue')).toBeTruthy();
    expect(widgetText()).toContain('19 genres');
  });

  it('distinguishes a valid zero from an unknown count', () => {
    render(<ZeroGenre />);
    expect(widgetText()).toContain('0 genre');
    expect(widgetText()).not.toContain('inconnu');
    cleanup();

    render(<UnknownCount />);
    expect(widgetText()).toContain('Nombre de genres inconnu');
    expect(widgetText()).not.toMatch(/\d/);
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

describe('GenresCountWidget', () => {
  it('uses the singular unit for a single genre', () => {
    render(<GenresCountWidget status="ready" genreCount={1} />);

    expect(widgetText()).toContain('1 genre');
    expect(widgetText()).not.toContain('1 genres');
  });

  it.each([undefined, -1, 2.5, Number.NaN])(
    'treats %s as an unknown count',
    (genreCount) => {
      render(<GenresCountWidget status="ready" genreCount={genreCount} />);

      expect(widgetText()).toContain('Nombre de genres inconnu');
    },
  );

  it('displays a custom error message', () => {
    render(
      <GenresCountWidget status="error" errorMessage="Genres indisponibles" />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Genres indisponibles');
  });
});
