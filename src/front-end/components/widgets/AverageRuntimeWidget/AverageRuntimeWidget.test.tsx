// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import AverageRuntimeWidget from './AverageRuntimeWidget';
import * as stories from './AverageRuntimeWidget.stories';

const {
  Nominal,
  NoData,
  Loading,
  Error: ErrorStory,
  Mobile,
} = composeStories(stories);

afterEach(cleanup);

function widgetText(): string {
  return (
    screen.getByRole('article', { name: 'Durée moyenne' }).textContent ?? ''
  );
}

describe('AverageRuntimeWidget stories', () => {
  it('renders the label, the 107 min demonstration value and its unit', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: the accessible label, value and unit are displayed.
    expect(
      screen.getByRole('heading', { level: 3, name: 'Durée moyenne' }),
    ).toBeTruthy();
    expect(widgetText()).toContain('107 min');
  });

  it('keeps the label and value readable in the narrow mobile story', () => {
    render(<Mobile />);

    expect(
      screen.getByRole('heading', { level: 3, name: 'Durée moyenne' }),
    ).toBeTruthy();
    expect(widgetText()).toContain('107 min');
  });

  it('shows a no-data message instead of zero when no runtime is known', () => {
    render(<NoData />);

    expect(widgetText()).toContain('Aucune durée connue');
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

describe('AverageRuntimeWidget', () => {
  it('rounds the provided average to whole minutes', () => {
    render(<AverageRuntimeWidget status="ready" averageRuntime={106.6} />);

    expect(widgetText()).toContain('107 min');
  });

  it.each([undefined, 0, -5, Number.NaN, Number.POSITIVE_INFINITY])(
    'treats %s as an unknown average runtime',
    (averageRuntime) => {
      render(
        <AverageRuntimeWidget status="ready" averageRuntime={averageRuntime} />,
      );

      expect(widgetText()).toContain('Aucune durée connue');
      expect(widgetText()).not.toContain(' min');
    },
  );

  it('displays a custom error message', () => {
    render(
      <AverageRuntimeWidget
        status="error"
        errorMessage="Durées indisponibles"
      />,
    );

    expect(screen.getByRole('alert').textContent).toBe('Durées indisponibles');
  });
});
