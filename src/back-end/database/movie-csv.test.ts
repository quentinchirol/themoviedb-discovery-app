import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { upsertGenres } from './genre-repository';
import {
  movieCsvColumns,
  parseMoviesCsv,
  upsertMoviesFromCsvRecords,
  type MovieCsvRecord,
} from './movie-csv';
import { createDatabaseSchema } from './schema';

const header = movieCsvColumns.join(',');

const validRow =
  '101,Film exemple,Example Movie,en,"Un résumé, avec ""guillemets""",2020-06-15,12.5,8,100,/poster.jpg,/backdrop.jpg,120,1000,3000,"[35,12]","[{""iso_3166_1"":""FR"",""name"":""France""},{""iso_3166_1"":""BE"",""name"":""Belgique""}]"';

const expectedRecord: MovieCsvRecord = {
  id: 101,
  title: 'Film exemple',
  originalTitle: 'Example Movie',
  releaseDate: '2020-06-15',
  overview: 'Un résumé, avec "guillemets"',
  originalLanguage: 'en',
  posterPath: '/poster.jpg',
  backdropPath: '/backdrop.jpg',
  popularity: 12.5,
  voteAverage: 8,
  voteCount: 100,
  runtime: 120,
  budget: 1000,
  revenue: 3000,
  genreIds: [35, 12],
  productionCountries: [
    { code: 'FR', name: 'France' },
    { code: 'BE', name: 'Belgique' },
  ],
};

type Column = (typeof movieCsvColumns)[number];

function rowWith(column: Column, value: string, others = {}) {
  const values: Record<string, string> = {
    id: '101',
    title: 'Film',
    original_title: 'Movie',
    original_language: '',
    overview: '',
    release_date: '',
    popularity: '',
    vote_average: '',
    vote_count: '',
    poster_path: '',
    backdrop_path: '',
    runtime: '',
    budget: '',
    revenue: '',
    genres: '',
    production_countries: '',
  };
  Object.assign(values, others, { [column]: value });
  return movieCsvColumns
    .map((name) => `"${values[name].replaceAll('"', '""')}"`)
    .join(',');
}

function csvWith(column: Column, value: string) {
  return `${header}\n${rowWith(column, value)}\n`;
}

let database: DatabaseSync | undefined;

afterEach(() => {
  database?.close();
  database = undefined;
});

function createTestDatabase(): DatabaseSync {
  database = new DatabaseSync(':memory:');
  createDatabaseSchema(database);
  upsertGenres(database, [
    { id: 12, name: 'Aventure' },
    { id: 18, name: 'Drame' },
    { id: 35, name: 'Comédie' },
  ]);
  return database;
}

describe('parseMoviesCsv', () => {
  it('parses a complete row with quoted commas, escaped quotes and JSON lists', () => {
    expect(parseMoviesCsv(`${header}\n${validRow}\n`)).toEqual([
      expectedRecord,
    ]);
  });

  it('accepts headers in any order and case, CRLF, BOM, spaces and empty lines', () => {
    const reversedHeader = [...movieCsvColumns]
      .reverse()
      .map((column) => column.toUpperCase())
      .join(',');
    const reversedRow = rowWith('title', 'Film inversé')
      .split(',')
      .reverse()
      .join(',');

    expect(
      parseMoviesCsv(`﻿${reversedHeader}\r\n\r\n ${reversedRow} \r\n`),
    ).toEqual([
      expect.objectContaining({ id: 101, title: 'Film inversé', genreIds: [] }),
    ]);
  });

  it('returns an empty list for a document containing only the headers', () => {
    expect(parseMoviesCsv(`${header}\n`)).toEqual([]);
  });

  it('keeps unknown values null and treats zero amounts as unknown', () => {
    const [record] = parseMoviesCsv(
      `${header}\n101,Film,Movie,,,,,,,,,0,0,0,,\n`,
    );

    expect(record).toEqual({
      id: 101,
      title: 'Film',
      originalTitle: 'Movie',
      releaseDate: null,
      overview: null,
      originalLanguage: null,
      posterPath: null,
      backdropPath: null,
      popularity: null,
      voteAverage: null,
      voteCount: null,
      runtime: null,
      budget: null,
      revenue: null,
      genreIds: [],
      productionCountries: [],
    });
  });

  it('removes repeated genres and keeps the last name of a repeated country', () => {
    const [record] = parseMoviesCsv(
      `${header}\n${rowWith('genres', '[18,18,35]', {
        production_countries: JSON.stringify([
          { iso_3166_1: 'FR', name: 'France' },
          { iso_3166_1: 'FR', name: 'République française' },
        ]),
      })}\n`,
    );

    expect(record.genreIds).toEqual([18, 35]);
    expect(record.productionCountries).toEqual([
      { code: 'FR', name: 'République française' },
    ]);
  });

  it.each([
    ['an empty document', ''],
    ['a missing column', 'id,title\n1,Film\n'],
    ['an unknown column', header.replace('revenue', 'income')],
    ['a duplicated column', header.replace('revenue', 'budget')],
  ])('rejects %s', (_label, csv) => {
    expect(() => parseMoviesCsv(csv)).toThrow(
      'Movies CSV header must contain exactly',
    );
  });

  it('rejects rows with a wrong number of columns', () => {
    expect(() => parseMoviesCsv(`${header}\n101,Film\n`)).toThrow(
      'Invalid movies CSV row 2: expected 16 columns.',
    );
  });

  it('rejects malformed quotes', () => {
    expect(() => parseMoviesCsv(`${header}\n101,"Film\n`)).toThrow(
      'Invalid movies CSV syntax',
    );
  });

  it.each([
    ['id', '0', 'id must be a positive integer'],
    ['id', 'abc', 'id must be a positive integer'],
    ['id', '9007199254740993', 'id must be a positive integer'],
    ['title', '', 'title is required'],
    ['original_title', '', 'original_title is required'],
    ['release_date', '2020', 'release_date must be empty or formatted'],
    ['popularity', '-1', 'popularity must be empty or a non-negative number'],
    ['popularity', 'abc', 'popularity must be empty or a non-negative number'],
    ['vote_average', '11', 'vote_average must be empty or a number between'],
    ['vote_count', '1.5', 'vote_count must be empty or a non-negative integer'],
    ['runtime', '-5', 'runtime must be empty or a non-negative integer'],
    ['budget', '1.5', 'budget must be empty or a non-negative integer'],
    ['revenue', 'many', 'revenue must be empty or a non-negative integer'],
    ['genres', 'not json', 'genres must be a JSON array'],
    ['genres', '{"id":18}', 'genres must be a JSON array'],
    ['genres', '["18"]', 'genres must only contain positive integer'],
    ['genres', '[0]', 'genres must only contain positive integer'],
    ['genres', '[1.5]', 'genres must only contain positive integer'],
    ['production_countries', '[null]', 'production_countries must contain'],
    [
      'production_countries',
      '[{"iso_3166_1":"fr","name":"France"}]',
      'production_countries must contain',
    ],
    [
      'production_countries',
      '[{"iso_3166_1":"FR","name":" "}]',
      'production_countries must contain',
    ],
    [
      'production_countries',
      '[{"iso_3166_1":"FR","name":3}]',
      'production_countries must contain',
    ],
    [
      'production_countries',
      '[{"name":"France"}]',
      'production_countries must contain',
    ],
  ] as const)('rejects an invalid %s value (%s)', (column, value, message) => {
    expect(() => parseMoviesCsv(csvWith(column, value))).toThrow(
      `Invalid movies CSV row 2: ${message}`,
    );
  });
});

describe('upsertMoviesFromCsvRecords', () => {
  it('inserts movies with their genre names and production countries', () => {
    const db = createTestDatabase();

    expect(
      upsertMoviesFromCsvRecords(
        db,
        [expectedRecord],
        '2024-01-01T00:00:00.000Z',
      ),
    ).toBe(1);

    expect(
      db
        .prepare('SELECT tmdb_id, title, release_year, observed_at FROM movies')
        .all(),
    ).toEqual([
      {
        tmdb_id: 101,
        title: 'Film exemple',
        release_year: 2020,
        observed_at: '2024-01-01T00:00:00.000Z',
      },
    ]);
    expect(
      db
        .prepare(
          'SELECT genre_id FROM movie_genres WHERE movie_id = 101 ORDER BY genre_id',
        )
        .all(),
    ).toEqual([{ genre_id: 12 }, { genre_id: 35 }]);
    expect(
      db
        .prepare(
          'SELECT countries_id, name FROM countries ORDER BY countries_id',
        )
        .all(),
    ).toEqual([
      { countries_id: 'BE', name: 'Belgique' },
      { countries_id: 'FR', name: 'France' },
    ]);
  });

  it('updates existing movies without duplicates or touching other movies', () => {
    const db = createTestDatabase();
    upsertMoviesFromCsvRecords(
      db,
      [expectedRecord, { ...expectedRecord, id: 202 }],
      '2024-01-01T00:00:00.000Z',
    );

    upsertMoviesFromCsvRecords(
      db,
      [
        {
          ...expectedRecord,
          title: 'Film actualisé',
          genreIds: [18],
          productionCountries: [{ code: 'CA', name: 'Canada' }],
        },
      ],
      '2025-01-01T00:00:00.000Z',
    );

    expect(
      db
        .prepare(
          'SELECT tmdb_id, title, first_imported_at, observed_at FROM movies ORDER BY tmdb_id',
        )
        .all(),
    ).toEqual([
      {
        tmdb_id: 101,
        title: 'Film actualisé',
        first_imported_at: '2024-01-01T00:00:00.000Z',
        observed_at: '2025-01-01T00:00:00.000Z',
      },
      {
        tmdb_id: 202,
        title: 'Film exemple',
        first_imported_at: '2024-01-01T00:00:00.000Z',
        observed_at: '2024-01-01T00:00:00.000Z',
      },
    ]);
    expect(
      db
        .prepare('SELECT genre_id FROM movie_genres WHERE movie_id = 101')
        .all(),
    ).toEqual([{ genre_id: 18 }]);
    expect(
      db
        .prepare(
          'SELECT country_code FROM movie_production_countries WHERE movie_id = 101',
        )
        .all(),
    ).toEqual([{ country_code: 'CA' }]);
  });

  it('keeps the last version of a repeated movie and ignores an empty batch', () => {
    const db = createTestDatabase();

    expect(upsertMoviesFromCsvRecords(db, [])).toBe(0);
    expect(
      upsertMoviesFromCsvRecords(db, [
        expectedRecord,
        { ...expectedRecord, title: 'Dernière version' },
      ]),
    ).toBe(1);
    expect(db.prepare('SELECT title FROM movies').all()).toEqual([
      { title: 'Dernière version' },
    ]);
  });

  it('rejects an unknown genre without writing any movie', () => {
    const db = createTestDatabase();

    expect(() =>
      upsertMoviesFromCsvRecords(db, [
        { ...expectedRecord, id: 202 },
        { ...expectedRecord, genreIds: [999] },
      ]),
    ).toThrow('Unknown genre 999 for movie 101: import genres before movies.');
    expect(
      db.prepare('SELECT COUNT(*) AS count FROM movies').get()?.count,
    ).toBe(0);
  });

  it('rolls back the whole batch when SQLite rejects a movie', () => {
    const db = createTestDatabase();
    db.exec(`
      CREATE TRIGGER reject_movie
      BEFORE INSERT ON movies
      WHEN NEW.tmdb_id = 202
      BEGIN
        SELECT RAISE(ABORT, 'movie rejected');
      END;
    `);

    expect(() =>
      upsertMoviesFromCsvRecords(db, [
        expectedRecord,
        { ...expectedRecord, id: 202 },
      ]),
    ).toThrow('movie rejected');
    expect(
      db.prepare('SELECT COUNT(*) AS count FROM movies').get()?.count,
    ).toBe(0);
  });
});
