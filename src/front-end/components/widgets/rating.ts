const ratingFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Scale displayed after a rating out of 10. */
export const RATING_SCALE = '/ 10';

/**
 * Formats a rating out of 10 in French with two decimals (for example
 * `6,78`). Returns `null` for a missing value or a value outside 0-10, which
 * must be displayed as unknown rather than zero. `0` is a valid rating.
 */
export function formatRating(rating: number | null | undefined): string | null {
  if (
    typeof rating !== 'number' ||
    !Number.isFinite(rating) ||
    rating < 0 ||
    rating > 10
  ) {
    return null;
  }
  return ratingFormatter.format(rating);
}
