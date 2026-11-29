// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import StatWidget from './StatWidget';

afterEach(cleanup);

describe('StatWidget', () => {
  it('renders the value, unit and subtitle when the data is ready', () => {
    render(
      <StatWidget
        title="Durée moyenne"
        subtitle="Films du catalogue"
        status="ready"
        value="107"
        unit="min"
        emptyMessage="Aucune durée"
      />,
    );

    const widget = screen.getByRole('article', { name: 'Durée moyenne' });
    expect(widget.getAttribute('aria-busy')).toBe('false');
    expect(screen.getByText('Films du catalogue')).toBeTruthy();
    expect(widget.textContent).toContain('107 min');
  });

  it('renders a value without unit or subtitle', () => {
    render(
      <StatWidget
        title="Genre dominant"
        status="ready"
        value="Drame"
        emptyMessage="Aucun genre"
      />,
    );

    const widget = screen.getByRole('article', { name: 'Genre dominant' });
    expect(widget.textContent).toBe('Genre dominantDrame');
  });

  it('renders a detail line under the value', () => {
    render(
      <StatWidget
        title="Pays le plus représenté"
        status="ready"
        value="France"
        detail="42 films"
        emptyMessage="Aucun pays"
      />,
    );

    expect(screen.getByText('France').className).toBe('stat-widget-number');
    expect(screen.getByText('42 films')).toBeTruthy();
  });

  it('styles a text value differently from a number', () => {
    render(
      <StatWidget
        title="Genre dominant"
        status="ready"
        value="Drame"
        textValue
        emptyMessage="Aucun genre"
      />,
    );

    expect(screen.getByText('Drame').className).toBe(
      'stat-widget-number stat-widget-text',
    );
  });

  it('renders the empty message when no value is known', () => {
    render(
      <StatWidget
        title="Note moyenne"
        status="ready"
        value={null}
        emptyMessage="Aucune note"
      />,
    );

    expect(screen.getByText('Aucune note')).toBeTruthy();
  });

  it('renders loading and error states instead of the value', () => {
    render(
      <StatWidget
        title="Note moyenne"
        status="loading"
        value="6,78"
        emptyMessage="Aucune note"
      />,
    );
    expect(screen.getByRole('status').textContent).toBe('Chargement…');
    expect(screen.queryByText('6,78')).toBeNull();
    cleanup();

    render(
      <StatWidget
        title="Note moyenne"
        status="error"
        value="6,78"
        emptyMessage="Aucune note"
      />,
    );
    expect(screen.getByRole('alert').textContent).toBe(
      'Impossible de charger les données.',
    );
    expect(screen.queryByText('6,78')).toBeNull();
  });
});
