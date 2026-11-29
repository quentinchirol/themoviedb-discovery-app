// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import MostProfitableMovieWidget from './MostProfitableMovieWidget';
import * as stories from './MostProfitableMovieWidget.stories';

const {
  Nominal,
  MissingPoster,
  NoEligibleMovie,
  Loading,
  Error: ErrorStory,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Film le plus rentable' })
      .textContent ?? ''
  );
}

describe('MostProfitableMovieWidget stories', () => {
  it('renders the title, year and 69 667,36 % ROI', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: movie information and the provided ROI percentage.
    expect(
      screen.getByRole('heading', { level: 3, name: 'Film le plus rentable' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('img', { name: 'Affiche de Paranormal Activity' }),
    ).toBeTruthy();
    expect(screen.getByText('Paranormal Activity')).toBeTruthy();
    expect(screen.getByText('2007')).toBeTruthy();
    expect(widgetText()).toMatch(
      /Retour sur investissement : 69\s667,36 % ROI/,
    );
  });

  it('uses the poster replacement when the poster is missing', () => {
    render(<MissingPoster />);

    expect(
      screen.getByRole('img', {
        name: 'Affiche indisponible pour Paranormal Activity',
      }),
    ).toBeTruthy();
    expect(widgetText()).toMatch(/69\s667,36 % ROI/);
  });

  it('shows a message when no movie is eligible', () => {
    render(<NoEligibleMovie />);

    expect(widgetText()).toContain(
      'Aucun film éligible (budget et recettes connus)',
    );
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

describe('MostProfitableMovieWidget', () => {
  it('displays an unknown ROI instead of zero', () => {
    render(
      <MostProfitableMovieWidget
        status="ready"
        movie={{ title: 'Film', releaseYear: 2020, roi: null }}
      />,
    );

    expect(widgetText()).toContain('ROI inconnu');
    expect(widgetText()).not.toContain('% ROI');
  });

  it('displays a valid zero ROI', () => {
    render(
      <MostProfitableMovieWidget
        status="ready"
        movie={{ title: 'Film', releaseYear: 2020, roi: 0 }}
      />,
    );

    expect(widgetText()).toContain('0,00 % ROI');
  });

  it('displays a custom error message', () => {
    render(
      <MostProfitableMovieWidget
        status="error"
        errorMessage="ROI indisponible"
      />,
    );

    expect(screen.getByRole('alert').textContent).toBe('ROI indisponible');
  });
});
