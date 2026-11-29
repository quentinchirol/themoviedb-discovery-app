import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Command } from 'commander';
import { parseCountriesCsv } from './database/country-csv.ts';
import {
  cleanUnusedCountries,
  upsertCountries,
} from './database/country-repository.ts';
import { syncMoviesFromDiscover } from './database/movie.ts';
import {
  parseMoviesCsv,
  upsertMoviesFromCsvRecords,
} from './database/movie-csv.ts';
import { openMoviesDatabase } from './database/schema.ts';
import { parseGenresCsv } from './database/genre-csv-parser.ts';
import {
  cleanUnusedGenres,
  upsertGenres,
} from './database/genre-repository.ts';

const defaultDatabasePath = 'data/database.sqlite';

export function initializeDatabase(path: string): string {
  const databasePath = resolve(path);
  const database = openMoviesDatabase(databasePath);
  database.close();

  return databasePath;
}

export function importCountries(
  csvFile: string,
  path: string,
): { databasePath: string; countryCount: number } {
  const countries = parseCountriesCsv(readFileSync(csvFile, 'utf8'));
  const databasePath = resolve(path);
  const database = openMoviesDatabase(databasePath);

  try {
    upsertCountries(database, countries);
    return {
      databasePath,
      countryCount: new Set(countries.map((country) => country.code)).size,
    };
  } finally {
    database.close();
  }
}

export function removeUnusedCountries(path: string): {
  databasePath: string;
  countryCount: number;
} {
  const databasePath = resolve(path);
  const database = openMoviesDatabase(databasePath);

  try {
    return { databasePath, countryCount: cleanUnusedCountries(database) };
  } finally {
    database.close();
  }
}

export async function importMovies(
  year: string,
  databaseFile: string,
  csvFile: string,
  maxPages: number,
  accessToken: string,
  fetcher: typeof fetch = fetch,
): Promise<{ databasePath: string; csvPath: string; movieCount: number }> {
  const databasePath = resolve(databaseFile);
  const csvPath = resolve(csvFile);
  const database = openMoviesDatabase(databasePath);

  try {
    const movieCount = await syncMoviesFromDiscover({
      database,
      year,
      accessToken,
      csvPath,
      maxPages,
      fetcher,
    });
    return { databasePath, csvPath, movieCount };
  } finally {
    database.close();
  }
}

export function addGenresFromCsv(
  csvPath: string,
  path = defaultDatabasePath,
): { importedCount: number; databasePath: string } {
  const genres = parseGenresCsv(readFileSync(csvPath, 'utf8'));
  const databasePath = resolve(path);
  const database = openMoviesDatabase(databasePath);

  try {
    upsertGenres(database, genres);
    return {
      importedCount: new Set(genres.map((genre) => genre.id)).size,
      databasePath,
    };
  } finally {
    database.close();
  }
}

export function cleanGenresFromDatabase(path = defaultDatabasePath): {
  deletedCount: number;
  databasePath: string;
} {
  const databasePath = resolve(path);
  const database = openMoviesDatabase(databasePath);

  try {
    return {
      deletedCount: cleanUnusedGenres(database),
      databasePath,
    };
  } finally {
    database.close();
  }
}

export function addMoviesFromCsv(
  csvPath: string,
  path = defaultDatabasePath,
): { importedCount: number; databasePath: string } {
  const records = parseMoviesCsv(readFileSync(csvPath, 'utf8'));
  const databasePath = resolve(path);
  const database = openMoviesDatabase(databasePath);

  try {
    return {
      importedCount: upsertMoviesFromCsvRecords(database, records),
      databasePath,
    };
  } finally {
    database.close();
  }
}

export function createProgram(): Command {
  const program = new Command();

  program
    .name('backend-cli')
    .description('Initialize and manage the SQLite movie database.')
    .option(
      '-p, --path <path>',
      'SQLite database file path',
      defaultDatabasePath,
    )
    .command('add-genres <csv-file>')
    .description('Import or update genres from a CSV file.')
    .action((csvPath: string) => {
      const { path } = program.opts<{ path: string }>();
      const { importedCount, databasePath } = addGenresFromCsv(csvPath, path);
      console.log(`Imported ${importedCount} genres into ${databasePath}`);
    });

  program
    .command('clean-genres')
    .description('Delete genres that are not associated with any movie.')
    .action(() => {
      const { path } = program.opts<{ path: string }>();
      const { deletedCount, databasePath } = cleanGenresFromDatabase(path);
      console.log(`Removed ${deletedCount} unused genres from ${databasePath}`);
    });

  program.action(() => {
    const { path } = program.opts<{ path: string }>();
    const databasePath = initializeDatabase(path);
    console.log(`Database initialized at ${databasePath}`);
  });

  program
    .command('add-countries')
    .description('Import or update countries from a CSV file.')
    .argument('<csv-file>', 'CSV file containing code and name columns')
    .action((csvFile: string) => {
      const { path } = program.opts<{ path: string }>();
      const result = importCountries(csvFile, path);
      console.log(
        `Imported ${result.countryCount} ${result.countryCount === 1 ? 'country' : 'countries'} into ${result.databasePath}`,
      );
    });

  program
    .command('clean-countries')
    .description('Remove countries not associated with a movie.')
    .action(() => {
      const { path } = program.opts<{ path: string }>();
      const result = removeUnusedCountries(path);
      console.log(
        `Removed ${result.countryCount} unused ${result.countryCount === 1 ? 'country' : 'countries'} from ${result.databasePath}`,
      );
    });

  program
    .command('add-movies')
    .description('Import or update movies from a CSV file.')
    .argument('<csv-file>', 'CSV file using the data/movies.csv columns')
    .action((csvFile: string) => {
      const { path } = program.opts<{ path: string }>();
      const { importedCount, databasePath } = addMoviesFromCsv(csvFile, path);
      console.log(
        `Imported ${importedCount} ${importedCount === 1 ? 'movie' : 'movies'} into ${databasePath}`,
      );
    });

  program
    .command('sync-movies')
    .description(
      'Fetch movies from TMDB Discover and update the CSV and SQLite database.',
    )
    .argument('<year>', 'release year to discover')
    .option('--csv <path>', 'CSV output path', 'data/movies.csv')
    .option('--pages <count>', 'maximum Discover pages to fetch', '1')
    .action(async (year: string, options: { csv: string; pages: string }) => {
      const { path } = program.opts<{ path: string }>();
      const { tmdbAccessToken } = await import('./utils/config.ts');
      const result = await importMovies(
        year,
        path,
        options.csv,
        Number(options.pages),
        tmdbAccessToken!,
      );
      console.log(
        `Synchronized ${result.movieCount} movies into ${result.csvPath} and ${result.databasePath}`,
      );
    });

  return program;
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  await createProgram().parseAsync(process.argv);
}
