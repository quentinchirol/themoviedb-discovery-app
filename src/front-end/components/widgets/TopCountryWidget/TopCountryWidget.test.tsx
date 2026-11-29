// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import TopCountryWidget from './TopCountryWidget';
import * as stories from './TopCountryWidget.stories';

const {
  Nominal,
  LongName,
  NoCountry,
  Loading,
  Error: ErrorStory,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Pays le plus représenté' })
      .textContent ?? ''
  );
}

describe('TopCountryWidget stories', () => {
  it('renders the label, the country name and its movie count', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: label, provided name, count and unit are displayed.
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: 'Pays le plus représenté',
      }),
    ).toBeTruthy();
    expect(screen.getByText('United States of America')).toBeTruthy();
    expect(screen.getByText('725 films')).toBeTruthy();
  });

  it('displays a long country name as a wrapping text value', () => {
    render(<LongName />);

    const name = screen.getByText('Saint-Vincent-et-les-Grenadines');
    expect(name.className).toContain('stat-widget-text');
    expect(screen.getByText('1 film')).toBeTruthy();
  });

  it('shows a message when no production country is known', () => {
    render(<NoCountry />);

    expect(widgetText()).toContain('Aucun pays de production connu');
    expect(widgetText()).not.toContain('film ');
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

describe('TopCountryWidget', () => {
  it('displays the provided count as is, formatted in French', () => {
    render(
      <TopCountryWidget
        status="ready"
        countryName="France"
        movieCount={1250}
      />,
    );

    expect(screen.getByText(/^1\s250 films$/)).toBeTruthy();
  });

  it.each([undefined, null, -1, 2.5, Number.NaN])(
    'shows the country without a count when the count is %s',
    (movieCount) => {
      render(
        <TopCountryWidget
          status="ready"
          countryName="France"
          movieCount={movieCount}
        />,
      );

      expect(widgetText()).toContain('France');
      expect(widgetText()).not.toMatch(/films?$/);
    },
  );

  it('treats a blank country name as unknown', () => {
    render(<TopCountryWidget status="ready" countryName="  " movieCount={3} />);

    expect(widgetText()).toContain('Aucun pays de production connu');
  });

  it('displays a custom error message', () => {
    render(
      <TopCountryWidget status="error" errorMessage="Pays indisponibles" />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Pays indisponibles');
  });
});
