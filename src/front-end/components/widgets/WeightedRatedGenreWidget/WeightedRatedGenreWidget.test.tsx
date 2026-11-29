// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import WeightedRatedGenreWidget from './WeightedRatedGenreWidget';
import * as stories from './WeightedRatedGenreWidget.stories';

const {
  Nominal,
  UnknownWeightedRating,
  NoEligibleGenre,
  Loading,
  Error: ErrorStory,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Meilleure note pondérée' })
      .textContent ?? ''
  );
}

describe('WeightedRatedGenreWidget stories', () => {
  it('renders Animation with the provided 7,68 / 10 weighted rating', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: label, genre and the provided value, formatted but not weighted.
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: 'Meilleure note pondérée',
      }),
    ).toBeTruthy();
    expect(screen.getByText('Animation')).toBeTruthy();
    expect(screen.getByText('7,68 / 10')).toBeTruthy();
    expect(widgetText()).toContain('moyenne bayésienne');
  });

  it('shows an unknown weighted rating instead of zero', () => {
    render(<UnknownWeightedRating />);

    expect(screen.getByText('Note pondérée inconnue')).toBeTruthy();
    expect(widgetText()).not.toContain('/ 10');
  });

  it('shows a message when no genre is eligible', () => {
    render(<NoEligibleGenre />);

    expect(widgetText()).toContain('Aucun genre éligible');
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

describe('WeightedRatedGenreWidget', () => {
  it('displays the provided value as is, with two decimals', () => {
    render(
      <WeightedRatedGenreWidget
        status="ready"
        genreName="Drame"
        weightedRating={6.5}
      />,
    );

    expect(screen.getByText('6,50 / 10')).toBeTruthy();
  });

  it('displays a custom error message', () => {
    render(
      <WeightedRatedGenreWidget
        status="error"
        errorMessage="Notes indisponibles"
      />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Notes indisponibles');
  });
});
