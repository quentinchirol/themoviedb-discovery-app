import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { listCountries } from '../database/country-repository.ts';
import { listGenres } from '../database/genre-repository.ts';
import { createDatabaseSchema } from '../database/schema.ts';
import {
  createTmdbClient,
  syncCatalog,
  syncCountries,
  syncGenres,
  syncMovies,
  type TmdbClient,
} from './catalog-sync-service.ts';

let database: DatabaseSync | undefined;

afterEach(() => {
  database?.close();
  database = undefined;
});

function createTestDatabase(): DatabaseSync {
  database = new DatabaseSync(':memory:');
  createDatabaseSchema(database);
  return database;
}

function fakeClient(routes: Record<string, unknown | unknown[]>) {
  const pageIndexes = new Map<string, number>();
  const get = vi.fn(async (path: string) => {
    if (!(path in routes)) throw new Error(`Unexpected TMDB call to ${path}`);
    const route = routes[path];
    if (path !== '/configuration/countries' && Array.isArray(route)) {
      const index = pageIndexes.get(path) ?? 0;
      pageIndexes.set(path, index + 1);
      return route[index];
    }
    return route;
  });
  return { get } as TmdbClient & { get: typeof get };
}

const movieDetails = (id: number, overrides = {}) => ({
  id,
  title: `Film ${id}`,
  original_title: `Original ${id}`,
  release_date: '2020-05-01',
  runtime: 100,
  budget: 0,
  revenue: 1000,
  vote_count: 10,
  genres: [{ id: 18, name: 'Drame' }],
  production_countries: [{ iso_3166_1: 'FR', name: 'France' }],
  ...overrides,
});

function count(db: DatabaseSync, table: string): unknown {
  return db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get()?.count;
}

describe('createTmdbClient', () => {
  it('calls TMDB with the bearer token and query parameters', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockImplementation(
        async () => new Response(JSON.stringify({ ok: true })),
      );
    const client = createTmdbClient('secret-token', fetcher);

    await expect(
      client.get('/genre/movie/list', { language: 'fr-FR' }),
    ).resolves.toEqual({ ok: true });
    await client.get('/configuration/countries');

    expect(fetcher).toHaveBeenNthCalledWith(
      1,
      'https://api.themoviedb.org/3/genre/movie/list?language=fr-FR',
      {
        headers: {
          Authorization: 'Bearer secret-token',
          'Content-Type': 'application/json;charset=utf-8',
        },
      },
    );
    expect(fetcher.mock.calls[1][0]).toBe(
      'https://api.themoviedb.org/3/configuration/countries',
    );
  });

  it('rejects unsuccessful HTTP responses', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('{}', { status: 401 }));

    await expect(
      createTmdbClient('token', fetcher).get('/discover/movie'),
    ).rejects.toThrow(
      'TMDB API request to /discover/movie failed with status 401',
    );
  });

  it('uses the global fetch by default', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('[]'));
    vi.stubGlobal('fetch', fetcher);
    try {
      await expect(createTmdbClient('token').get('/x')).resolves.toEqual([]);
      expect(fetcher).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('syncGenres', () => {
  it('inserts and updates genres from the TMDB catalog', async () => {
    const db = createTestDatabase();
    const client = fakeClient({
      '/genre/movie/list': {
        genres: [
          { id: 35, name: ' Comédie ' },
          { id: 18, name: 'Drama' },
          { id: 18, name: 'Drame' },
        ],
      },
    });

    await expect(syncGenres(db, client)).resolves.toBe(2);
    expect(client.get).toHaveBeenCalledWith('/genre/movie/list', {
      language: 'fr-FR',
    });
    expect(listGenres(db)).toEqual([
      { id: 18, name: 'Drame' },
      { id: 35, name: 'Comédie' },
    ]);
  });

  it('forwards the requested language', async () => {
    const db = createTestDatabase();
    const client = fakeClient({ '/genre/movie/list': { genres: [] } });

    await expect(syncGenres(db, client, { language: 'en-US' })).resolves.toBe(
      0,
    );
    expect(client.get).toHaveBeenCalledWith('/genre/movie/list', {
      language: 'en-US',
    });
  });

  it.each([
    ['a null response', null],
    ['a response without genres', { genres: 'none' }],
    ['a null genre', { genres: [null] }],
    ['a non-integer identifier', { genres: [{ id: '18', name: 'Drame' }] }],
    ['a non-positive identifier', { genres: [{ id: 0, name: 'Drame' }] }],
    ['a missing name', { genres: [{ id: 18 }] }],
    ['a blank name', { genres: [{ id: 18, name: '  ' }] }],
  ])('rejects %s without modifying genres', async (_label, response) => {
    const db = createTestDatabase();

    await expect(
      syncGenres(db, fakeClient({ '/genre/movie/list': response })),
    ).rejects.toThrow('Invalid TMDB response from /genre/movie/list');
    expect(listGenres(db)).toEqual([]);
  });
});

describe('syncCountries', () => {
  it('stores localized names, falling back to the English name', async () => {
    const db = createTestDatabase();
    const client = fakeClient({
      '/configuration/countries': [
        { iso_3166_1: 'FR', english_name: 'France', native_name: 'France' },
        { iso_3166_1: 'DE', english_name: 'Germany', native_name: 'Allemagne' },
        { iso_3166_1: 'BE', english_name: 'Belgium', native_name: ' ' },
        { iso_3166_1: 'US', english_name: 'United States' },
        { iso_3166_1: 'DE', english_name: 'Germany', native_name: 'Allemagne' },
      ],
    });

    await expect(
      syncCountries(db, client, { language: 'fr-FR' }),
    ).resolves.toBe(4);
    expect(client.get).toHaveBeenCalledWith('/configuration/countries', {
      language: 'fr-FR',
    });
    expect(listCountries(db)).toEqual([
      { code: 'BE', name: 'Belgium' },
      { code: 'DE', name: 'Allemagne' },
      { code: 'FR', name: 'France' },
      { code: 'US', name: 'United States' },
    ]);
  });

  it('uses the default language', async () => {
    const db = createTestDatabase();
    const client = fakeClient({ '/configuration/countries': [] });

    await expect(syncCountries(db, client)).resolves.toBe(0);
    expect(client.get).toHaveBeenCalledWith('/configuration/countries', {
      language: 'fr-FR',
    });
  });

  it.each([
    ['a non-array response', { countries: [] }],
    ['a null country', [null]],
    ['an invalid code', [{ iso_3166_1: 'fr', english_name: 'France' }]],
    ['a missing code', [{ english_name: 'France' }]],
    ['a missing name', [{ iso_3166_1: 'FR', english_name: 3 }]],
  ])('rejects %s without modifying countries', async (_label, response) => {
    const db = createTestDatabase();

    await expect(
      syncCountries(db, fakeClient({ '/configuration/countries': response })),
    ).rejects.toThrow('Invalid TMDB response from /configuration/countries');
    expect(listCountries(db)).toEqual([]);
  });
});

describe('syncMovies', () => {
  it('fetches Discover pages, then details, and stores movies with relationships', async () => {
    const db = createTestDatabase();
    const client = fakeClient({
      '/discover/movie': [
        { results: [{ id: 1 }, { id: 2 }], total_pages: 2 },
        { results: [{ id: 2 }], total_pages: 2 },
      ],
      '/movie/1': movieDetails(1, {
        genres: [
          { id: 35, name: 'Comédie' },
          { id: 12, name: 'Aventure' },
        ],
        production_countries: [
          { iso_3166_1: 'FR', name: 'France' },
          { iso_3166_1: 'BE', name: 'Belgique' },
        ],
      }),
      '/movie/2': movieDetails(2, { runtime: null, revenue: 0 }),
    });

    await expect(
      syncMovies(db, client, {
        year: '2020',
        maxPages: 5,
        language: 'en-US',
        region: 'US',
      }),
    ).resolves.toBe(2);

    expect(client.get).toHaveBeenNthCalledWith(1, '/discover/movie', {
      primary_release_year: '2020',
      language: 'en-US',
      page: '1',
      region: 'US',
    });
    expect(client.get).toHaveBeenNthCalledWith(2, '/discover/movie', {
      primary_release_year: '2020',
      language: 'en-US',
      page: '2',
      region: 'US',
    });
    expect(client.get).toHaveBeenNthCalledWith(3, '/movie/1', {
      language: 'en-US',
    });
    expect(client.get).toHaveBeenCalledTimes(4);
    expect(
      db
        .prepare(
          'SELECT tmdb_id, release_year, runtime, budget, revenue FROM movies ORDER BY tmdb_id',
        )
        .all(),
    ).toEqual([
      {
        tmdb_id: 1,
        release_year: 2020,
        runtime: 100,
        budget: null,
        revenue: 1000,
      },
      {
        tmdb_id: 2,
        release_year: 2020,
        runtime: null,
        budget: null,
        revenue: null,
      },
    ]);
    expect(
      db
        .prepare(
          'SELECT genre_id FROM movie_genres WHERE movie_id = 1 ORDER BY genre_id',
        )
        .all(),
    ).toEqual([{ genre_id: 12 }, { genre_id: 35 }]);
    expect(
      db
        .prepare(
          'SELECT country_code FROM movie_production_countries WHERE movie_id = 1 ORDER BY country_code',
        )
        .all(),
    ).toEqual([{ country_code: 'BE' }, { country_code: 'FR' }]);
  });

  it('uses the default options and stops after the requested page count', async () => {
    const db = createTestDatabase();
    const client = fakeClient({
      '/discover/movie': [{ results: [{ id: 1 }], total_pages: 10 }],
      '/movie/1': movieDetails(1),
    });

    await expect(syncMovies(db, client, { year: '2020' })).resolves.toBe(1);
    expect(client.get).toHaveBeenNthCalledWith(1, '/discover/movie', {
      primary_release_year: '2020',
      language: 'fr-FR',
      page: '1',
      region: 'FR',
    });
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('updates an existing movie without duplicates or removing other years', async () => {
    const db = createTestDatabase();
    await syncMovies(
      db,
      fakeClient({
        '/discover/movie': [
          { results: [{ id: 1 }, { id: 9 }], total_pages: 1 },
        ],
        '/movie/1': movieDetails(1),
        '/movie/9': movieDetails(9, { release_date: '2015-01-01' }),
      }),
      { year: '2020' },
    );

    await syncMovies(
      db,
      fakeClient({
        '/discover/movie': [{ results: [{ id: 1 }], total_pages: 1 }],
        '/movie/1': movieDetails(1, {
          title: 'Titre actualisé',
          genres: [{ id: 35, name: 'Comédie' }],
          production_countries: [],
        }),
      }),
      { year: '2020' },
    );

    expect(count(db, 'movies')).toBe(2);
    expect(
      db.prepare('SELECT title FROM movies WHERE tmdb_id = 1').get(),
    ).toEqual({ title: 'Titre actualisé' });
    expect(
      db.prepare('SELECT genre_id FROM movie_genres WHERE movie_id = 1').all(),
    ).toEqual([{ genre_id: 35 }]);
    expect(
      db
        .prepare(
          'SELECT COUNT(*) AS count FROM movie_production_countries WHERE movie_id = 1',
        )
        .get()?.count,
    ).toBe(0);
  });

  it('stores nothing when Discover returns no movie', async () => {
    const db = createTestDatabase();
    const client = fakeClient({
      '/discover/movie': [{ results: [], total_pages: 0 }],
    });

    await expect(syncMovies(db, client, { year: '2020' })).resolves.toBe(0);
    expect(count(db, 'movies')).toBe(0);
  });

  it.each([
    ['202', 'Year must be a 4-digit number'],
    ['0999', 'Year must be a 4-digit number'],
  ])('rejects the year %s before calling TMDB', async (year, message) => {
    const db = createTestDatabase();
    const client = fakeClient({});

    await expect(syncMovies(db, client, { year })).rejects.toThrow(message);
    expect(client.get).not.toHaveBeenCalled();
  });

  it.each([0, 1.5])(
    'rejects %s as maximum page count before calling TMDB',
    async (maxPages) => {
      const db = createTestDatabase();
      const client = fakeClient({});

      await expect(
        syncMovies(db, client, { year: '2020', maxPages }),
      ).rejects.toThrow('maxPages must be a positive integer.');
      expect(client.get).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['a null page', null],
    ['a page without results', { total_pages: 1 }],
    ['a page without total pages', { results: [] }],
    ['a null result', { results: [null], total_pages: 1 }],
    ['a result without identifier', { results: [{ id: 'x' }], total_pages: 1 }],
  ])('rejects %s from Discover', async (_label, page) => {
    const db = createTestDatabase();

    await expect(
      syncMovies(db, fakeClient({ '/discover/movie': [page] }), {
        year: '2020',
      }),
    ).rejects.toThrow('Invalid TMDB response from /discover/movie');
  });

  it.each([
    ['null details', null],
    ['details for another movie', movieDetails(2)],
    ['details without genres', movieDetails(1, { genres: undefined })],
    [
      'details without production countries',
      movieDetails(1, { production_countries: undefined }),
    ],
  ])('rejects %s and stores no movie', async (_label, details) => {
    const db = createTestDatabase();
    const client = fakeClient({
      '/discover/movie': [{ results: [{ id: 1 }], total_pages: 1 }],
      '/movie/1': details,
    });

    await expect(syncMovies(db, client, { year: '2020' })).rejects.toThrow(
      'Invalid TMDB response from /movie/1',
    );
    expect(count(db, 'movies')).toBe(0);
  });

  it('rolls back every movie when SQLite rejects one of them', async () => {
    const db = createTestDatabase();
    const client = fakeClient({
      '/discover/movie': [{ results: [{ id: 1 }, { id: 2 }], total_pages: 1 }],
      '/movie/1': movieDetails(1),
      '/movie/2': movieDetails(2, { vote_average: 42 }),
    });

    await expect(syncMovies(db, client, { year: '2020' })).rejects.toThrow();
    expect(count(db, 'movies')).toBe(0);
  });
});

describe('syncCatalog', () => {
  it('updates genres, countries, then movies and reports each count', async () => {
    const db = createTestDatabase();
    const client = fakeClient({
      '/genre/movie/list': { genres: [{ id: 18, name: 'Drame' }] },
      '/configuration/countries': [
        { iso_3166_1: 'FR', english_name: 'France', native_name: 'France' },
        { iso_3166_1: 'BE', english_name: 'Belgium', native_name: 'Belgique' },
      ],
      '/discover/movie': [{ results: [{ id: 1 }], total_pages: 1 }],
      '/movie/1': movieDetails(1),
    });

    await expect(
      syncCatalog(db, client, { year: '2020', language: 'fr-FR' }),
    ).resolves.toEqual({ genreCount: 1, countryCount: 2, movieCount: 1 });
    expect(client.get.mock.calls.map(([path]) => path)).toEqual([
      '/genre/movie/list',
      '/configuration/countries',
      '/discover/movie',
      '/movie/1',
    ]);
    expect(count(db, 'genres')).toBe(1);
    expect(count(db, 'countries')).toBe(2);
    expect(count(db, 'movies')).toBe(1);
  });
});
