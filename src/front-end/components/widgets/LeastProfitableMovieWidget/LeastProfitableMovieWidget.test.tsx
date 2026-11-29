// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import LeastProfitableMovieWidget from './LeastProfitableMovieWidget';
import * as stories from './LeastProfitableMovieWidget.stories';

const {
  TotalLoss,
  ZeroRoi,
  UnknownRoi,
  MissingPoster,
  Loading,
  Error: ErrorStory,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Film le moins rentable' })
      .textContent ?? ''
  );
}

describe('LeastProfitableMovieWidget stories', () => {
  it('renders the movie with a -100 % ROI, keeping the negative sign', () => {
    // Arrange and act
    render(<TotalLoss />);

    // Assert: movie information and the signed ROI percentage.
    expect(
      screen.getByRole('heading', { level: 3, name: 'Film le moins rentable' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('img', {
        name: 'Affiche de The Adventures of Pluto Nash',
      }),
    ).toBeTruthy();
    expect(screen.getByText('The Adventures of Pluto Nash')).toBeTruthy();
    expect(screen.getByText('2002')).toBeTruthy();
    expect(widgetText()).toMatch(
      /Retour sur investissement : [-−]100,00 % ROI/,
    );
  });

  it('distinguishes a negative ROI, a valid zero ROI and an unknown ROI', () => {
    render(<TotalLoss />);
    expect(widgetText()).toMatch(/[-−]100,00 % ROI/);
    cleanup();

    render(<ZeroRoi />);
    expect(widgetText()).toContain('0,00 % ROI');
    expect(widgetText()).not.toMatch(/[-−]0,00/);
    cleanup();

    render(<UnknownRoi />);
    expect(widgetText()).toContain('ROI inconnu');
    expect(widgetText()).not.toContain('% ROI');
  });

  it('uses the poster replacement when the poster is missing', () => {
    render(<MissingPoster />);

    expect(
      screen.getByRole('img', {
        name: 'Affiche indisponible pour The Adventures of Pluto Nash',
      }),
    ).toBeTruthy();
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

describe('LeastProfitableMovieWidget', () => {
  it('shows a message when no movie is eligible', () => {
    render(<LeastProfitableMovieWidget status="ready" movie={null} />);

    expect(widgetText()).toContain(
      'Aucun film éligible (budget et recettes connus)',
    );
  });

  it('displays a custom error message', () => {
    render(
      <LeastProfitableMovieWidget
        status="error"
        errorMessage="ROI indisponible"
      />,
    );

    expect(screen.getByRole('alert').textContent).toBe('ROI indisponible');
  });
});
