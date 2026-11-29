// @vitest-environment jsdom

import { composeStories } from '@storybook/react-vite';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import * as stories from './DashboardWidgets.stories';

const { Nominal, NoData, Loading, Error: ErrorStory } = composeStories(stories);

afterEach(cleanup);

const expectedLayout = {
  Catalogue: [
    'Films en base',
    'Durée moyenne',
    'Note moyenne',
    'Pays le plus représenté',
  ],
  'Films remarquables': [
    'Film le mieux noté',
    'Film le plus populaire',
    'Film le plus rentable',
    'Film le moins rentable',
  ],
  Genres: [
    'Genres représentés',
    'Genre dominant',
    'Meilleure note',
    'Meilleure note pondérée',
  ],
};

function widgetNames(section: HTMLElement): string[] {
  return within(section)
    .getAllByRole('article')
    .map(
      (article) =>
        within(article).getByRole('heading', { level: 3 }).textContent,
    ) as string[];
}

describe('DashboardWidgets', () => {
  it('lays out the twelve widgets in three ordered groups', () => {
    // Arrange and act
    render(<Nominal />);

    // Assert: each group contains its widgets in the expected order.
    expect(screen.getAllByRole('article')).toHaveLength(12);
    for (const [group, widgets] of Object.entries(expectedLayout)) {
      const section = screen.getByRole('region', { name: group });
      expect(widgetNames(section)).toEqual(widgets);
    }
  });

  it('passes each indicator to its widget', () => {
    render(<Nominal />);

    const text = document.body.textContent ?? '';
    expect(text).toMatch(/1\s250 films/);
    expect(text).toContain('107 min');
    expect(text).toContain('6,78 / 10');
    expect(text).toContain('United States of America');
    expect(text).toContain('725 films');
    expect(text).toContain('9,1 / 10');
    expect(text).toMatch(/1\s036,49 popularité/);
    expect(text).toMatch(/69\s667,36 % ROI/);
    expect(text).toMatch(/[-−]100,00 % ROI/);
    expect(text).toContain('19 genres');
    expect(text).toContain('322 films');
    expect(text).toContain('7,41 / 10');
    expect(text).toContain('7,68 / 10');
  });

  it('shows every widget as loading together', () => {
    render(<Loading />);

    expect(screen.getAllByRole('status')).toHaveLength(12);
    for (const article of screen.getAllByRole('article')) {
      expect(article.getAttribute('aria-busy')).toBe('true');
    }
  });

  it('shows every widget in error together', () => {
    render(<ErrorStory />);

    expect(screen.getAllByRole('alert')).toHaveLength(12);
  });

  it('shows the no-data message of every widget when no indicator is known', () => {
    render(<NoData />);

    expect(screen.getAllByRole('article')).toHaveLength(12);
    expect(screen.queryAllByRole('img')).toHaveLength(0);
    const text = document.body.textContent ?? '';
    for (const message of [
      'Nombre de films inconnu',
      'Aucune durée connue',
      'Aucune note disponible',
      'Aucun pays de production connu',
      'Aucun film noté',
      'Aucun film disponible',
      'Aucun film éligible (budget et recettes connus)',
      'Nombre de genres inconnu',
      'Aucun genre connu',
      'Aucun genre noté',
      'Aucun genre éligible',
    ]) {
      expect(text).toContain(message);
    }
  });
});
