import { describe, expect, it } from 'vitest';
import { formatRating, RATING_SCALE } from './rating';

describe('formatRating', () => {
  it.each([
    [6.78, '6,78'],
    [7, '7,00'],
    [0, '0,00'],
    [10, '10,00'],
  ])('formats %s with two decimals in French', (rating, expected) => {
    expect(formatRating(rating)).toBe(expected);
  });

  it.each([undefined, null, -0.1, 10.01, Number.NaN])(
    'returns null for the unknown or invalid value %s',
    (rating) => {
      expect(formatRating(rating)).toBeNull();
    },
  );

  it('exposes the rating scale', () => {
    expect(RATING_SCALE).toBe('/ 10');
  });
});
