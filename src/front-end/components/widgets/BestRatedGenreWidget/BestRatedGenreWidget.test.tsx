// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import BestRatedGenreWidget from './BestRatedGenreWidget';
import * as stories from './BestRatedGenreWidget.stories';

const {
  Nominal,
  GenreWithoutRating,
  LongName,
  Loading,
  Error: ErrorStory,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Meilleure note' }).textContent ?? ''
  );
}

describe('BestRatedGenreWidget stories', () => {
  it('renders Animation with 7,41 / 10 as a simple average', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: label, genre, French two-decimal rating and scale.
    expect(
      screen.getByRole('heading', { level: 3, name: 'Meilleure note' }),
    ).toBeTruthy();
    expect(screen.getByText('Animation')).toBeTruthy();
    expect(screen.getByText('7,41 / 10')).toBeTruthy();
    expect(widgetText()).toContain('moyenne simple');
    expect(widgetText()).not.toMatch(/pondérée/);
  });

  it('never shows a genre without valid ratings as rated zero', () => {
    render(<GenreWithoutRating />);

    expect(screen.getByText('Documentaire')).toBeTruthy();
    expect(screen.getByText('Aucune note valide')).toBeTruthy();
    expect(widgetText()).not.toContain('0,00');
  });

  it('displays a long genre name as a wrapping text value', () => {
    render(<LongName />);

    expect(
      screen.getByText('Science-Fiction & Fantastique').className,
    ).toContain('stat-widget-text');
    expect(screen.getByText('7,41 / 10')).toBeTruthy();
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

describe('BestRatedGenreWidget', () => {
  it('formats a valid zero rating', () => {
    render(
      <BestRatedGenreWidget
        status="ready"
        genreName="Drame"
        averageRating={0}
      />,
    );

    expect(screen.getByText('0,00 / 10')).toBeTruthy();
  });

  it('shows a message when no genre is rated', () => {
    render(<BestRatedGenreWidget status="ready" genreName={null} />);

    expect(widgetText()).toContain('Aucun genre noté');
  });

  it('displays a custom error message', () => {
    render(
      <BestRatedGenreWidget
        status="error"
        errorMessage="Notes indisponibles"
      />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Notes indisponibles');
  });
});
