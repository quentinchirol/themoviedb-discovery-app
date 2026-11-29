// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import DashboardPage from './DashboardPage';

afterEach(cleanup);

describe('DashboardPage', () => {
  it('renders the movies dashboard with all its widgets', () => {
    // Arrange and act: render the page.
    render(<DashboardPage />);

    // Assert: the title, the demo notice and the twelve widgets are displayed.
    expect(screen.getByRole('main')).toBeTruthy();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Tableau de bord des films',
      }),
    ).toBeTruthy();
    expect(screen.getByRole('note').textContent).toContain(
      'Données de démonstration',
    );
    for (const group of ['Catalogue', 'Films remarquables', 'Genres']) {
      expect(screen.getByRole('region', { name: group })).toBeTruthy();
    }
    expect(screen.getAllByRole('article')).toHaveLength(12);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
