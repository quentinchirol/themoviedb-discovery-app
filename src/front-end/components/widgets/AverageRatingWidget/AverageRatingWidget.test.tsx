// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import AverageRatingWidget from './AverageRatingWidget';
import * as stories from './AverageRatingWidget.stories';

const {
  Nominal,
  ZeroRating,
  NoRatings,
  Loading,
  Error: ErrorStory,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Note moyenne' }).textContent ?? ''
  );
}

describe('AverageRatingWidget stories', () => {
  it('renders 6,78 / 10 in French format as a simple average', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: label, French two-decimal value, scale and simple average.
    expect(
      screen.getByRole('heading', { level: 3, name: 'Note moyenne' }),
    ).toBeTruthy();
    expect(widgetText()).toContain('6,78 / 10');
    expect(widgetText()).toContain('Moyenne simple, non pondérée');
  });

  it('distinguishes a valid zero rating from missing ratings', () => {
    render(<ZeroRating />);
    expect(widgetText()).toContain('0,00 / 10');
    cleanup();

    render(<NoRatings />);
    expect(widgetText()).toContain('Aucune note disponible');
    expect(widgetText()).not.toContain('/ 10');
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

describe('AverageRatingWidget', () => {
  it.each([
    [7, '7,00 / 10'],
    [6.786, '6,79 / 10'],
    [10, '10,00 / 10'],
  ])('formats %s with two decimals', (averageRating, expected) => {
    render(
      <AverageRatingWidget status="ready" averageRating={averageRating} />,
    );

    expect(widgetText()).toContain(expected);
  });

  it.each([undefined, -1, 10.5, Number.NaN])(
    'treats %s as an unknown rating',
    (averageRating) => {
      render(
        <AverageRatingWidget status="ready" averageRating={averageRating} />,
      );

      expect(widgetText()).toContain('Aucune note disponible');
    },
  );

  it('displays a custom error message', () => {
    render(
      <AverageRatingWidget status="error" errorMessage="Notes indisponibles" />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Notes indisponibles');
  });
});
