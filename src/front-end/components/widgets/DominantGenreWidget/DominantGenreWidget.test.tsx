// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import DominantGenreWidget from './DominantGenreWidget';
import * as stories from './DominantGenreWidget.stories';

const {
  Nominal,
  LongName,
  NoGenre,
  Loading,
  Error: ErrorStory,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Genre dominant' }).textContent ?? ''
  );
}

describe('DominantGenreWidget stories', () => {
  it('renders the label, Drame and 322 films', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: label, provided genre name, count and unit are displayed.
    expect(
      screen.getByRole('heading', { level: 3, name: 'Genre dominant' }),
    ).toBeTruthy();
    expect(screen.getByText('Drame')).toBeTruthy();
    expect(screen.getByText('322 films')).toBeTruthy();
  });

  it('displays a long genre name as a wrapping text value', () => {
    render(<LongName />);

    expect(
      screen.getByText('Science-Fiction & Fantastique').className,
    ).toContain('stat-widget-text');
    expect(screen.getByText('1 film')).toBeTruthy();
  });

  it('shows a message when no genre is known', () => {
    render(<NoGenre />);

    expect(widgetText()).toContain('Aucun genre connu');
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

describe('DominantGenreWidget', () => {
  it('displays the provided count as is, without recounting', () => {
    render(
      <DominantGenreWidget
        status="ready"
        genreName="Comédie"
        movieCount={1500}
      />,
    );

    expect(screen.getByText(/^1\s500 films$/)).toBeTruthy();
  });

  it('shows the genre without a count when the count is unknown', () => {
    render(<DominantGenreWidget status="ready" genreName="Comédie" />);

    expect(widgetText()).toContain('Comédie');
    expect(widgetText()).not.toMatch(/films?$/);
  });

  it('treats a blank genre name as unknown', () => {
    render(<DominantGenreWidget status="ready" genreName=" " movieCount={3} />);

    expect(widgetText()).toContain('Aucun genre connu');
  });

  it('displays a custom error message', () => {
    render(
      <DominantGenreWidget
        status="error"
        errorMessage="Genres indisponibles"
      />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Genres indisponibles');
  });
});
