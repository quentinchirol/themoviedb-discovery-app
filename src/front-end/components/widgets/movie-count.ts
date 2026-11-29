const numberFormatter = new Intl.NumberFormat('fr-FR');

/**
 * Formats a movie count in French with its unit (`film` for 0 and 1,
 * `films` otherwise). Returns `undefined` for a missing, negative or
 * non-integer count, so that no count is displayed rather than a wrong one.
 */
export function formatMovieCount(
  movieCount: number | null | undefined,
): string | undefined {
  if (
    typeof movieCount !== 'number' ||
    !Number.isInteger(movieCount) ||
    movieCount < 0
  ) {
    return undefined;
  }
  return `${numberFormatter.format(movieCount)} ${movieCount < 2 ? 'film' : 'films'}`;
}
