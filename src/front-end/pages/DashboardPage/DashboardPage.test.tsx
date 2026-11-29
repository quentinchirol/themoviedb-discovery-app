// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import DashboardPage from './DashboardPage';

afterEach(cleanup);

describe('DashboardPage', () => {
  it('renders the movies dashboard page without any widget', () => {
    // Arrange and act: render the page.
    render(<DashboardPage />);

    // Assert: the page title and its empty widgets area are displayed.
    expect(screen.getByRole('main')).toBeTruthy();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Tableau de bord des films',
      }),
    ).toBeTruthy();
    const widgetsSection = screen.getByRole('region', { name: 'Widgets' });
    expect(widgetsSection).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain(
      "Aucun widget n'est encore configuré.",
    );
  });
});
