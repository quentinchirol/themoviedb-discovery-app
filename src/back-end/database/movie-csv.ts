import { parse } from 'csv-parse/sync';
import type { DatabaseSync } from 'node:sqlite';
import { findGenreById } from './genre-repository.ts';
import { upsertMovies, type MovieForStorage } from './schema.ts';

export type MovieCsvRecord = Omit<MovieForStorage, 'genres'> & {
  genreIds: number[];
};

export const movieCsvColumns = [
  'id',
  'title',
  'original_title',
  'original_language',
  'overview',
  'release_date',
  'popularity',
  'vote_average',
  'vote_count',
  'poster_path',
  'backdrop_path',
  'runtime',
  'budget',
  'revenue',
  'genres',
  'production_countries',
] as const;

type MovieCsvColumn = (typeof movieCsvColumns)[number];
type CsvRow = Record<MovieCsvColumn, string>;

class MovieCsvError extends Error {
  constructor(rowNumber: number, column: MovieCsvColumn, expected: string) {
    super(`Invalid movies CSV row ${rowNumber}: ${column} ${expected}.`);
  }
}

function isCsvRecord(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((field) => typeof field === 'string')
  );
}

function optionalText(value: string): string | null {
  return value === '' ? null : value;
}

function requiredText(
  row: CsvRow,
  column: MovieCsvColumn,
  rowNumber: number,
): string {
  const value = row[column];
  if (value === '') throw new MovieCsvError(rowNumber, column, 'is required');
  return value;
}

function positiveId(value: string): number | undefined {
  if (!/^\d+$/.test(value)) return undefined;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

function optionalNumber(
  row: CsvRow,
  column: MovieCsvColumn,
  rowNumber: number,
  isValid: (value: number) => boolean,
  expected: string,
): number | null {
  const value = row[column];
  if (value === '') return null;
  const number = Number(value);
  if (!Number.isFinite(number) || !isValid(number)) {
    throw new MovieCsvError(rowNumber, column, expected);
  }
  return number;
}

function optionalPositiveAmount(
  row: CsvRow,
  column: MovieCsvColumn,
  rowNumber: number,
): number | null {
  const value = optionalNumber(
    row,
    column,
    rowNumber,
    (number) => Number.isSafeInteger(number) && number >= 0,
    'must be empty or a non-negative integer',
  );
  return value === 0 ? null : value;
}

function parseJson(
  row: CsvRow,
  column: MovieCsvColumn,
  rowNumber: number,
): unknown[] {
  const value = row[column];
  if (value === '') return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    parsed = undefined;
  }
  if (!Array.isArray(parsed)) {
    throw new MovieCsvError(rowNumber, column, 'must be a JSON array');
  }
  return parsed;
}

function parseGenreIds(row: CsvRow, rowNumber: number): number[] {
  const ids = parseJson(row, 'genres', rowNumber).map((value) =>
    typeof value === 'number' ? positiveId(String(value)) : undefined,
  );
  if (ids.some((id) => id === undefined)) {
    throw new MovieCsvError(
      rowNumber,
      'genres',
      'must only contain positive integer identifiers',
    );
  }
  return [...new Set(ids as number[])];
}

function parseProductionCountries(
  row: CsvRow,
  rowNumber: number,
): MovieForStorage['productionCountries'] {
  const countries = new Map<string, string>();
  for (const value of parseJson(row, 'production_countries', rowNumber)) {
    const country = value as { iso_3166_1?: unknown; name?: unknown } | null;
    const code = country?.iso_3166_1;
    const name = typeof country?.name === 'string' ? country.name.trim() : '';
    if (typeof code !== 'string' || !/^[A-Z]{2}$/.test(code) || name === '') {
      throw new MovieCsvError(
        rowNumber,
        'production_countries',
        'must contain objects with a two-letter iso_3166_1 code and a name',
      );
    }
    countries.set(code, name);
  }
  return [...countries].map(([code, name]) => ({ code, name }));
}

function toMovieCsvRecord(row: CsvRow, rowNumber: number): MovieCsvRecord {
  const id = positiveId(row.id);
  if (id === undefined) {
    throw new MovieCsvError(rowNumber, 'id', 'must be a positive integer');
  }

  const releaseDate = optionalText(row.release_date);
  if (releaseDate !== null && !/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) {
    throw new MovieCsvError(
      rowNumber,
      'release_date',
      'must be empty or formatted as YYYY-MM-DD',
    );
  }

  return {
    id,
    title: requiredText(row, 'title', rowNumber),
    originalTitle: requiredText(row, 'original_title', rowNumber),
    releaseDate,
    overview: optionalText(row.overview),
    originalLanguage: optionalText(row.original_language),
    posterPath: optionalText(row.poster_path),
    backdropPath: optionalText(row.backdrop_path),
    popularity: optionalNumber(
      row,
      'popularity',
      rowNumber,
      (value) => value >= 0,
      'must be empty or a non-negative number',
    ),
    voteAverage: optionalNumber(
      row,
      'vote_average',
      rowNumber,
      (value) => value >= 0 && value <= 10,
      'must be empty or a number between 0 and 10',
    ),
    voteCount: optionalNumber(
      row,
      'vote_count',
      rowNumber,
      (value) => Number.isSafeInteger(value) && value >= 0,
      'must be empty or a non-negative integer',
    ),
    runtime: optionalPositiveAmount(row, 'runtime', rowNumber),
    budget: optionalPositiveAmount(row, 'budget', rowNumber),
    revenue: optionalPositiveAmount(row, 'revenue', rowNumber),
    genreIds: parseGenreIds(row, rowNumber),
    productionCountries: parseProductionCountries(row, rowNumber),
  };
}

export function parseMoviesCsv(contents: string): MovieCsvRecord[] {
  let records: unknown;
  try {
    records = parse(contents, {
      bom: true,
      skip_empty_lines: true,
      relax_column_count: true,
      trim: true,
    });
  } catch (error) {
    throw new Error(`Invalid movies CSV syntax: ${String(error)}`, {
      cause: error,
    });
  }

  const [header, ...rows] = records as unknown[];
  const normalizedHeader = isCsvRecord(header)
    ? header.map((column) => column.toLowerCase())
    : [];
  if (
    normalizedHeader.length !== movieCsvColumns.length ||
    new Set(normalizedHeader).size !== movieCsvColumns.length ||
    !movieCsvColumns.every((column) => normalizedHeader.includes(column))
  ) {
    throw new Error(
      `Movies CSV header must contain exactly ${movieCsvColumns.join(', ')}.`,
    );
  }

  return rows.map((row, index) => {
    const rowNumber = index + 2;
    if (!isCsvRecord(row) || row.length !== movieCsvColumns.length) {
      throw new Error(
        `Invalid movies CSV row ${rowNumber}: expected ${movieCsvColumns.length} columns.`,
      );
    }

    const values = Object.fromEntries(
      normalizedHeader.map((column, columnIndex) => [column, row[columnIndex]]),
    ) as CsvRow;
    return toMovieCsvRecord(values, rowNumber);
  });
}

export function upsertMoviesFromCsvRecords(
  database: DatabaseSync,
  records: Iterable<MovieCsvRecord>,
  observedAt = new Date().toISOString(),
): number {
  const movies: MovieForStorage[] = [];
  for (const { genreIds, ...movie } of records) {
    const genres = genreIds.map((genreId) => {
      const genre = findGenreById(database, genreId);
      if (!genre) {
        throw new Error(
          `Unknown genre ${genreId} for movie ${movie.id}: import genres before movies.`,
        );
      }
      return genre;
    });
    movies.push({ ...movie, genres });
  }

  return upsertMovies(database, movies, observedAt);
}
