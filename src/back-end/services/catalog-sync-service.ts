import type { DatabaseSync } from 'node:sqlite';
import {
  upsertCountries,
  type Country,
} from '../database/country-repository.ts';
import { upsertGenres, type Genre } from '../database/genre-repository.ts';
import {
  toMovieForStorage,
  type TmdbMovieDetailsForStorage,
} from '../database/movie.ts';
import { upsertMovies, type MovieForStorage } from '../database/schema.ts';
import { DEFAULT_LANGUAGE, DEFAULT_REGION } from '../utils/constants.ts';

const TMDB_API_BASE_URL = 'https://api.themoviedb.org/3';

export type TmdbClient = {
  get<T>(path: string, params?: Record<string, string>): Promise<T>;
};

export type CatalogSyncOptions = {
  language?: string;
  region?: string;
};

export type MovieSyncOptions = CatalogSyncOptions & {
  year: string;
  maxPages?: number;
};

export type CatalogSyncResult = {
  genreCount: number;
  countryCount: number;
  movieCount: number;
};

type TmdbGenreListResponse = { genres: Genre[] };

type TmdbCountry = {
  iso_3166_1: string;
  english_name: string;
  native_name?: string;
};

type TmdbDiscoverResponse = {
  results: Array<{ id: number }>;
  total_pages: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function invalidResponse(endpoint: string): Error {
  return new Error(`Invalid TMDB response from ${endpoint}`);
}

export function createTmdbClient(
  accessToken: string,
  fetcher: typeof fetch = fetch,
): TmdbClient {
  return {
    async get<T>(path: string, params: Record<string, string> = {}) {
      const query = new URLSearchParams(params).toString();
      const url = `${TMDB_API_BASE_URL}${path}${query ? `?${query}` : ''}`;
      const response = await fetcher(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json;charset=utf-8',
        },
      });
      if (!response.ok) {
        throw new Error(
          `TMDB API request to ${path} failed with status ${response.status}`,
        );
      }
      return (await response.json()) as T;
    },
  };
}

export async function syncGenres(
  database: DatabaseSync,
  client: TmdbClient,
  { language = DEFAULT_LANGUAGE }: CatalogSyncOptions = {},
): Promise<number> {
  const data = await client.get<TmdbGenreListResponse>('/genre/movie/list', {
    language,
  });
  if (!isRecord(data) || !Array.isArray(data.genres)) {
    throw invalidResponse('/genre/movie/list');
  }

  const genres = data.genres.map((genre: unknown) => {
    if (
      !isRecord(genre) ||
      !Number.isSafeInteger(genre.id) ||
      (genre.id as number) <= 0 ||
      typeof genre.name !== 'string' ||
      genre.name.trim() === ''
    ) {
      throw invalidResponse('/genre/movie/list');
    }
    return { id: genre.id as number, name: genre.name.trim() };
  });

  upsertGenres(database, genres);
  return new Set(genres.map((genre) => genre.id)).size;
}

export async function syncCountries(
  database: DatabaseSync,
  client: TmdbClient,
  { language = DEFAULT_LANGUAGE }: CatalogSyncOptions = {},
): Promise<number> {
  const data = await client.get<TmdbCountry[]>('/configuration/countries', {
    language,
  });
  if (!Array.isArray(data)) throw invalidResponse('/configuration/countries');

  const countries: Country[] = data.map((country: unknown) => {
    if (!isRecord(country)) throw invalidResponse('/configuration/countries');
    const code = country.iso_3166_1;
    const localizedName =
      typeof country.native_name === 'string' ? country.native_name.trim() : '';
    const englishName =
      typeof country.english_name === 'string'
        ? country.english_name.trim()
        : '';
    const name = localizedName || englishName;
    if (typeof code !== 'string' || !/^[A-Z]{2}$/.test(code) || !name) {
      throw invalidResponse('/configuration/countries');
    }
    return { code, name };
  });

  upsertCountries(database, countries);
  return new Set(countries.map((country) => country.code)).size;
}

export async function syncMovies(
  database: DatabaseSync,
  client: TmdbClient,
  {
    year,
    maxPages = 1,
    language = DEFAULT_LANGUAGE,
    region = DEFAULT_REGION,
  }: MovieSyncOptions,
): Promise<number> {
  if (!/^\d{4}$/.test(year) || Number(year) < 1000) {
    throw new Error('Year must be a 4-digit number between 1000 and 9999.');
  }
  if (!Number.isInteger(maxPages) || maxPages < 1) {
    throw new Error('maxPages must be a positive integer.');
  }

  const movieIds = new Set<number>();
  let totalPages = 1;
  for (let page = 1; page <= maxPages && page <= totalPages; page += 1) {
    const data = await client.get<TmdbDiscoverResponse>('/discover/movie', {
      primary_release_year: year,
      language,
      page: String(page),
      region,
    });
    if (
      !isRecord(data) ||
      !Array.isArray(data.results) ||
      !Number.isInteger(data.total_pages)
    ) {
      throw invalidResponse('/discover/movie');
    }

    totalPages = data.total_pages;
    for (const movie of data.results as unknown[]) {
      if (!isRecord(movie) || !Number.isSafeInteger(movie.id)) {
        throw invalidResponse('/discover/movie');
      }
      movieIds.add(movie.id as number);
    }
  }

  const movies: MovieForStorage[] = [];
  for (const id of movieIds) {
    const details = await client.get<TmdbMovieDetailsForStorage>(
      `/movie/${id}`,
      { language },
    );
    if (
      !isRecord(details) ||
      details.id !== id ||
      !Array.isArray(details.genres) ||
      !Array.isArray(details.production_countries)
    ) {
      throw invalidResponse(`/movie/${id}`);
    }
    movies.push(toMovieForStorage(details));
  }

  return upsertMovies(database, movies);
}

export async function syncCatalog(
  database: DatabaseSync,
  client: TmdbClient,
  options: MovieSyncOptions,
): Promise<CatalogSyncResult> {
  const genreCount = await syncGenres(database, client, options);
  const countryCount = await syncCountries(database, client, options);
  const movieCount = await syncMovies(database, client, options);

  return { genreCount, countryCount, movieCount };
}
