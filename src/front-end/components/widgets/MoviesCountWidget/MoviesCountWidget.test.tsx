// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import MoviesCountWidget from './MoviesCountWidget';
import * as stories from './MoviesCountWidget.stories';

const {
  Nominal,
  SingleMovie,
  EmptyDatabase,
  UnknownCount,
  Loading,
  Error: ErrorStory,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Films en base' }).textContent ?? ''
  );
}

describe('MoviesCountWidget stories', () => {
  it('renders the nominal story with a French formatted count and unit', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: label, formatted value and plural unit are displayed.
    expect(
      screen.getByRole('heading', { level: 3, name: 'Films en base' }),
    ).toBeTruthy();
    expect(widgetText()).toMatch(/1\s250 films/);
  });

  it('uses the singular unit for a single movie', () => {
    render(<SingleMovie />);

    expect(widgetText()).toContain('1 film');
    expect(widgetText()).not.toContain('films');
  });

  it('displays zero as a valid count, distinct from an unknown count', () => {
    render(<EmptyDatabase />);
    expect(widgetText()).toContain('0 film');
    expect(widgetText()).not.toContain('films');
    cleanup();

    render(<UnknownCount />);
    expect(widgetText()).toContain('Nombre de films inconnu');
    expect(widgetText()).not.toMatch(/\d/);
  });

  it('announces the loading state', () => {
    render(<Loading />);

    expect(screen.getByRole('status').textContent).toBe('Chargement…');
    expect(
      screen
        .getByRole('article', { name: 'Films en base' })
        .getAttribute('aria-busy'),
    ).toBe('true');
  });

  it('announces the error state', () => {
    render(<ErrorStory />);

    expect(screen.getByRole('alert').textContent).toBe(
      'Impossible de charger les données.',
    );
  });
});

describe('MoviesCountWidget', () => {
  it('treats a missing or non-finite count as unknown', () => {
    render(<MoviesCountWidget status="ready" />);
    expect(widgetText()).toContain('Nombre de films inconnu');
    cleanup();

    render(<MoviesCountWidget status="ready" count={Number.NaN} />);
    expect(widgetText()).toContain('Nombre de films inconnu');
  });

  it('displays a custom error message', () => {
    render(
      <MoviesCountWidget status="error" errorMessage="Base indisponible" />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Base indisponible');
  });
});
