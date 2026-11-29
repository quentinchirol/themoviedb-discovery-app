import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addGenresFromCsv,
  addMoviesFromCsv,
  cleanGenresFromDatabase,
  createProgram,
  importCountries,
  importMovies,
  initializeDatabase,
  removeUnusedCountries,
} from './backend-cli.ts';
import { listGenres, upsertGenres } from './database/genre-repository.ts';

const cliPath = fileURLToPath(new URL('./backend-cli.ts', import.meta.url));
const sampleGenresCsvPath = fileURLToPath(
  new URL('../../data/genres.csv', import.meta.url),
);
const sampleMoviesCsvPath = fileURLToPath(
  new URL('../../data/movies.csv', import.meta.url),
);
let temporaryDirectory = '';
let originalWorkingDirectory = '';

afterEach(() => {
  if (originalWorkingDirectory) {
    process.chdir(originalWorkingDirectory);
    originalWorkingDirectory = '';
  }
  if (temporaryDirectory) {
    rmSync(temporaryDirectory, { recursive: true, force: true });
    temporaryDirectory = '';
  }
});

function expectSQLiteDatabase(path: string): void {
  const database = new DatabaseSync(path);

  try {
    const result = database.prepare('SELECT sqlite_version() AS version').get();
    const tables = database
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
      )
      .all()
      .map((row) => row.name);

    expect(result?.version).toBeTypeOf('string');
    expect(tables).toEqual(
      expect.arrayContaining([
        'movies',
        'genres',
        'countries',
        'movie_genres',
        'movie_production_countries',
      ]),
    );
  } finally {
    database.close();
  }
}

describe('backend CLI', () => {
  it('imports all genres from the example CSV file', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const databasePath = join(temporaryDirectory, 'movies.sqlite');

    expect(
      addGenresFromCsv(sampleGenresCsvPath, databasePath).importedCount,
    ).toBe(19);
    const database = new DatabaseSync(databasePath);
    try {
      expect(listGenres(database)).toHaveLength(19);
    } finally {
      database.close();
    }
  });

  it('imports genres into the default database and reports the count and path', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    originalWorkingDirectory = process.cwd();
    process.chdir(temporaryDirectory);
    const csvPath = join(temporaryDirectory, 'genres.csv');
    writeFileSync(csvPath, 'id,name\n18,Drama\n35,Comedy\n18,Drame\n');
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      createProgram().parse(['add-genres', csvPath], { from: 'user' });

      expect(log).toHaveBeenCalledWith(
        `Imported 2 genres into ${join(temporaryDirectory, 'data/database.sqlite')}`,
      );
      const database = new DatabaseSync(
        join(temporaryDirectory, 'data/database.sqlite'),
      );
      try {
        expect(listGenres(database)).toEqual([
          { id: 18, name: 'Drame' },
          { id: 35, name: 'Comedy' },
        ]);
      } finally {
        database.close();
      }
    } finally {
      log.mockRestore();
    }
  });

  it('imports genres into a custom database selected before the command', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const csvPath = join(temporaryDirectory, 'genres.csv');
    const databasePath = join(temporaryDirectory, 'custom', 'movies.sqlite');
    writeFileSync(csvPath, 'name,id\nAdventure,12\n');
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      createProgram().parse(['--path', databasePath, 'add-genres', csvPath], {
        from: 'user',
      });

      expect(log).toHaveBeenCalledWith(
        `Imported 1 genres into ${databasePath}`,
      );
      const database = new DatabaseSync(databasePath);
      try {
        expect(listGenres(database)).toEqual([{ id: 12, name: 'Adventure' }]);
      } finally {
        database.close();
      }
    } finally {
      log.mockRestore();
    }
  });

  it('validates the CSV before creating or opening the selected database', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const csvPath = join(temporaryDirectory, 'invalid.csv');
    const databasePath = join(
      temporaryDirectory,
      'not-created',
      'movies.sqlite',
    );
    writeFileSync(csvPath, 'id,title\n18,Drama\n');

    expect(() =>
      createProgram().parse(['--path', databasePath, 'add-genres', csvPath], {
        from: 'user',
      }),
    ).toThrow('header must contain exactly id and name');
    expect(existsSync(databasePath)).toBe(false);
  });

  it('rolls back a failed CSV import and closes the database connection', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const csvPath = join(temporaryDirectory, 'genres.csv');
    const databasePath = join(temporaryDirectory, 'movies.sqlite');
    writeFileSync(csvPath, 'id,name\n18,Drama\n35,Comedy\n');
    initializeDatabase(databasePath);

    const setup = new DatabaseSync(databasePath);
    setup.exec(`
      CREATE TRIGGER reject_comedy
      BEFORE INSERT ON genres
      WHEN NEW.tmdb_id = 35
      BEGIN
        SELECT RAISE(ABORT, 'genre rejected');
      END;
    `);
    setup.close();

    expect(() => addGenresFromCsv(csvPath, databasePath)).toThrow(
      'genre rejected',
    );
    const database = new DatabaseSync(databasePath);
    try {
      expect(listGenres(database)).toEqual([]);
      database.exec('DROP TRIGGER reject_comedy');
      upsertGenres(database, [{ id: 18, name: 'Drama' }]);
      expect(listGenres(database)).toEqual([{ id: 18, name: 'Drama' }]);
    } finally {
      database.close();
    }
  });

  it('removes only unassociated genres and reports the custom database path', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const databasePath = join(temporaryDirectory, 'movies.sqlite');
    initializeDatabase(databasePath);

    const setup = new DatabaseSync(databasePath);
    try {
      upsertGenres(setup, [
        { id: 12, name: 'Adventure' },
        { id: 18, name: 'Drama' },
      ]);
      setup
        .prepare(
          `INSERT INTO movies (
            tmdb_id, title, original_title, first_imported_at, observed_at
          ) VALUES (101, 'Film', 'Movie', '2024-01-01', '2024-01-01')`,
        )
        .run();
      setup
        .prepare(
          'INSERT INTO movie_genres (movie_id, genre_id) VALUES (101, 18)',
        )
        .run();
    } finally {
      setup.close();
    }

    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      createProgram().parse(['--path', databasePath, 'clean-genres'], {
        from: 'user',
      });

      expect(log).toHaveBeenCalledWith(
        `Removed 1 unused genres from ${databasePath}`,
      );
      const database = new DatabaseSync(databasePath);
      try {
        expect(listGenres(database)).toEqual([{ id: 18, name: 'Drama' }]);
      } finally {
        database.close();
      }
    } finally {
      log.mockRestore();
    }
  });

  it('reports zero deleted genres when cleaning an empty database', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const databasePath = join(temporaryDirectory, 'movies.sqlite');
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      const result = cleanGenresFromDatabase(databasePath);

      expect(result).toEqual({ deletedCount: 0, databasePath });
      expect(log).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it('initializes a database when called as a module function', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const databasePath = join(temporaryDirectory, 'function', 'movies.sqlite');

    expect(initializeDatabase(databasePath)).toBe(databasePath);
    expectSQLiteDatabase(databasePath);
  });

  it('runs the command action when the CLI module is the process entry point', async () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const customPath = join(temporaryDirectory, 'entrypoint', 'movies.sqlite');
    const originalArgv = process.argv;
    process.argv = [process.execPath, cliPath, '--path', customPath];
    vi.resetModules();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      await import('./backend-cli.ts');
      expect(log).toHaveBeenCalledWith(`Database initialized at ${customPath}`);
      expectSQLiteDatabase(customPath);
    } finally {
      process.argv = originalArgv;
      log.mockRestore();
    }
  });

  it('does not parse CLI arguments when imported without an entry-point path', async () => {
    const originalArgv = process.argv;
    process.argv = [process.execPath];
    vi.resetModules();

    try {
      await import('./backend-cli.ts');
    } finally {
      process.argv = originalArgv;
    }
  });

  it('creates the initialized database at the default path', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));

    const output = execFileSync(process.execPath, [cliPath], {
      cwd: temporaryDirectory,
      encoding: 'utf8',
    });

    expect(output).toContain(
      `Database initialized at ${join(temporaryDirectory, 'data/database.sqlite')}`,
    );
    expectSQLiteDatabase(join(temporaryDirectory, 'data/database.sqlite'));
  });

  it('creates the initialized database at the path passed with --path', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const customPath = join(temporaryDirectory, 'custom', 'custom.sqlite');

    const output = execFileSync(
      process.execPath,
      [cliPath, '--path', customPath],
      { encoding: 'utf8' },
    );

    expect(output).toContain(`Database initialized at ${customPath}`);
    expectSQLiteDatabase(customPath);
  });

  it('imports countries from a CSV into the selected database and reports the count', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const csvPath = join(temporaryDirectory, 'countries.csv');
    const databasePath = join(temporaryDirectory, 'custom', 'movies.sqlite');
    writeFileSync(
      csvPath,
      'code,name\nFR,French Republic\nUS,United States\nFR,France\n',
    );

    const output = execFileSync(
      process.execPath,
      [cliPath, '--path', databasePath, 'add-countries', csvPath],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    writeFileSync(csvPath, 'code,name\nFR,Updated France\n');
    const updateOutput = execFileSync(
      process.execPath,
      [cliPath, '--path', databasePath, 'add-countries', csvPath],
      { encoding: 'utf8' },
    );
    const database = new DatabaseSync(databasePath);

    try {
      expect(output).toContain(`Imported 2 countries into ${databasePath}`);
      expect(updateOutput).toContain(`Imported 1 country into ${databasePath}`);
      expect(
        database
          .prepare(
            'SELECT countries_id, name FROM countries ORDER BY countries_id',
          )
          .all(),
      ).toEqual([
        { countries_id: 'FR', name: 'Updated France' },
        { countries_id: 'US', name: 'United States' },
      ]);
    } finally {
      database.close();
    }
  });

  it('synchronizes Discover movies into the selected CSV and SQLite database', async () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const csvPath = join(temporaryDirectory, 'output', 'movies.csv');
    const databasePath = join(temporaryDirectory, 'custom', 'movies.sqlite');
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ results: [{ id: 42 }], total_pages: 1 })),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 42,
            title: 'Movie',
            original_title: 'Movie',
            genres: [{ id: 18, name: 'Drama' }],
            production_countries: [{ iso_3166_1: 'FR', name: 'France' }],
          }),
        ),
      );

    await expect(
      importMovies('2024', databasePath, csvPath, 1, 'test-token', fetcher),
    ).resolves.toEqual({
      databasePath,
      csvPath,
      movieCount: 1,
    });

    const database = new DatabaseSync(databasePath);
    try {
      expect(
        database.prepare('SELECT tmdb_id, title FROM movies').all(),
      ).toEqual([{ tmdb_id: 42, title: 'Movie' }]);
      expect(readFileSync(csvPath, 'utf8')).toContain('42,Movie,Movie');
    } finally {
      database.close();
    }
  });

  it('runs the sync-movies CLI command with the configured TMDB token', async () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const csvPath = join(temporaryDirectory, 'movies.csv');
    const databasePath = join(temporaryDirectory, 'movies.sqlite');
    const originalArgv = process.argv;
    process.argv = [
      process.execPath,
      cliPath,
      '--path',
      databasePath,
      'sync-movies',
      '2024',
      '--csv',
      csvPath,
      '--pages',
      '1',
    ];
    vi.resetModules();
    vi.doMock('./utils/config.ts', () => ({ tmdbAccessToken: 'test-token' }));
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({ results: [{ id: 42 }], total_pages: 1 }),
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              id: 42,
              title: 'Movie',
              original_title: 'Movie',
              genres: [],
              production_countries: [],
            }),
          ),
        ),
    );
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      await import('./backend-cli.ts');
      expect(log).toHaveBeenCalledWith(
        `Synchronized 1 movies into ${csvPath} and ${databasePath}`,
      );
      const database = new DatabaseSync(databasePath);
      try {
        expect(database.prepare('SELECT tmdb_id FROM movies').all()).toEqual([
          { tmdb_id: 42 },
        ]);
      } finally {
        database.close();
      }
    } finally {
      process.argv = originalArgv;
      log.mockRestore();
      vi.unstubAllGlobals();
      vi.doUnmock('./utils/config.ts');
    }
  });

  it('validates the CSV before creating the database', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const csvPath = join(temporaryDirectory, 'invalid.csv');
    const databasePath = join(temporaryDirectory, 'not-created.sqlite');
    writeFileSync(csvPath, 'code,name\nfr,France\n');

    expect(() =>
      execFileSync(
        process.execPath,
        [cliPath, '--path', databasePath, 'add-countries', csvPath],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      ),
    ).toThrow();
    expect(existsSync(databasePath)).toBe(false);
  });

  it('reports the number of removed countries and preserves countries used by movies', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const databasePath = join(temporaryDirectory, 'movies.sqlite');
    initializeDatabase(databasePath);
    const database = new DatabaseSync(databasePath);

    try {
      database
        .prepare(
          "INSERT INTO countries (countries_id, name) VALUES ('FR', 'France'), ('BE', 'Belgium')",
        )
        .run();
      database
        .prepare(
          `INSERT INTO movies (
            tmdb_id, title, original_title, first_imported_at, observed_at
          ) VALUES (1, 'Film', 'Film', 'now', 'now')`,
        )
        .run();
      database
        .prepare(
          'INSERT INTO movie_production_countries (movie_id, country_code) VALUES (1, ?)',
        )
        .run('FR');
    } finally {
      database.close();
    }

    const output = execFileSync(
      process.execPath,
      [cliPath, '--path', databasePath, 'clean-countries'],
      { encoding: 'utf8' },
    );
    const resultDatabase = new DatabaseSync(databasePath);

    try {
      expect(output).toContain(`Removed 1 unused country from ${databasePath}`);
      expect(
        resultDatabase.prepare('SELECT countries_id FROM countries').all(),
      ).toEqual([{ countries_id: 'FR' }]);
    } finally {
      resultDatabase.close();
    }
  });

  it('rolls back the import and closes the database when an upsert fails', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const csvPath = join(temporaryDirectory, 'countries.csv');
    const databasePath = join(temporaryDirectory, 'movies.sqlite');
    initializeDatabase(databasePath);
    const database = new DatabaseSync(databasePath);

    try {
      database
        .prepare(
          "CREATE TRIGGER reject_us BEFORE INSERT ON countries WHEN NEW.countries_id = 'US' BEGIN SELECT RAISE(ABORT, 'rejected country'); END",
        )
        .run();
    } finally {
      database.close();
    }
    writeFileSync(csvPath, 'code,name\nFR,France\nUS,United States\n');

    expect(() =>
      execFileSync(
        process.execPath,
        [cliPath, '--path', databasePath, 'add-countries', csvPath],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      ),
    ).toThrow();

    const resultDatabase = new DatabaseSync(databasePath);
    try {
      expect(
        resultDatabase.prepare('SELECT countries_id FROM countries').all(),
      ).toEqual([]);
    } finally {
      resultDatabase.close();
    }
  });

  it('imports countries through the module function and closes the database after a failed import', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const csvPath = join(temporaryDirectory, 'countries.csv');
    const databasePath = join(temporaryDirectory, 'movies.sqlite');
    initializeDatabase(databasePath);
    writeFileSync(csvPath, 'code,name\nFR,France\nUS,United States\n');

    expect(importCountries(csvPath, databasePath)).toEqual({
      databasePath,
      countryCount: 2,
    });

    const database = new DatabaseSync(databasePath);
    try {
      database
        .prepare(
          "CREATE TRIGGER reject_gb BEFORE INSERT ON countries WHEN NEW.countries_id = 'GB' BEGIN SELECT RAISE(ABORT, 'rejected country'); END",
        )
        .run();
    } finally {
      database.close();
    }

    writeFileSync(csvPath, 'code,name\nGB,United Kingdom\n');
    expect(() => importCountries(csvPath, databasePath)).toThrow(
      'rejected country',
    );

    const resultDatabase = new DatabaseSync(databasePath);
    try {
      expect(
        resultDatabase
          .prepare('SELECT countries_id FROM countries ORDER BY countries_id')
          .all(),
      ).toEqual([{ countries_id: 'FR' }, { countries_id: 'US' }]);
    } finally {
      resultDatabase.close();
    }
  });

  it('removes unused countries through the module function', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const databasePath = join(temporaryDirectory, 'movies.sqlite');
    initializeDatabase(databasePath);
    const database = new DatabaseSync(databasePath);

    try {
      database
        .prepare(
          "INSERT INTO countries (countries_id, name) VALUES ('FR', 'France')",
        )
        .run();
    } finally {
      database.close();
    }

    expect(removeUnusedCountries(databasePath)).toEqual({
      databasePath,
      countryCount: 1,
    });
  });

  it('runs the country subcommands as CLI entry points and reports singular and plural counts', async () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const csvPath = join(temporaryDirectory, 'countries.csv');
    const databasePath = join(temporaryDirectory, 'movies.sqlite');
    const originalArgv = process.argv;
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      writeFileSync(csvPath, 'code,name\nFR,France\nBE,Belgium\n');
      process.argv = [
        process.execPath,
        cliPath,
        '--path',
        databasePath,
        'add-countries',
        csvPath,
      ];
      vi.resetModules();
      await import('./backend-cli.ts');
      expect(log).toHaveBeenLastCalledWith(
        `Imported 2 countries into ${databasePath}`,
      );

      writeFileSync(csvPath, 'code,name\nFR,France\n');
      process.argv = [
        process.execPath,
        cliPath,
        '--path',
        databasePath,
        'add-countries',
        csvPath,
      ];
      vi.resetModules();
      await import('./backend-cli.ts');
      expect(log).toHaveBeenLastCalledWith(
        `Imported 1 country into ${databasePath}`,
      );

      const database = new DatabaseSync(databasePath);
      try {
        database
          .prepare(
            `INSERT INTO movies (
              tmdb_id, title, original_title, first_imported_at, observed_at
            ) VALUES (1, 'Film', 'Film', 'now', 'now')`,
          )
          .run();
        database
          .prepare(
            'INSERT INTO movie_production_countries (movie_id, country_code) VALUES (1, ?)',
          )
          .run('FR');
      } finally {
        database.close();
      }

      process.argv = [
        process.execPath,
        cliPath,
        '--path',
        databasePath,
        'clean-countries',
      ];
      vi.resetModules();
      await import('./backend-cli.ts');
      expect(log).toHaveBeenLastCalledWith(
        `Removed 1 unused country from ${databasePath}`,
      );

      process.argv = [
        process.execPath,
        cliPath,
        '--path',
        databasePath,
        'clean-countries',
      ];
      vi.resetModules();
      await import('./backend-cli.ts');
      expect(log).toHaveBeenLastCalledWith(
        `Removed 0 unused countries from ${databasePath}`,
      );
    } finally {
      process.argv = originalArgv;
      log.mockRestore();
    }
  });

  it('imports the sample movies CSV once the genres are known', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const databasePath = join(temporaryDirectory, 'movies.sqlite');
    addGenresFromCsv(sampleGenresCsvPath, databasePath);

    expect(addMoviesFromCsv(sampleMoviesCsvPath, databasePath)).toEqual({
      importedCount: 10,
      databasePath,
    });
    expect(addMoviesFromCsv(sampleMoviesCsvPath, databasePath)).toEqual({
      importedCount: 10,
      databasePath,
    });

    const database = new DatabaseSync(databasePath);
    try {
      expect(
        database.prepare('SELECT COUNT(*) AS count FROM movies').get()?.count,
      ).toBe(10);
      expect(
        database
          .prepare(
            'SELECT country_code FROM movie_production_countries WHERE movie_id = 713704 ORDER BY country_code',
          )
          .all(),
      ).toEqual([
        { country_code: 'IE' },
        { country_code: 'NZ' },
        { country_code: 'US' },
      ]);
    } finally {
      database.close();
    }
  });

  it('runs add-movies on the selected database and reports singular and plural counts', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const databasePath = join(temporaryDirectory, 'custom', 'movies.sqlite');
    const csvPath = join(temporaryDirectory, 'movies.csv');
    const header =
      'id,title,original_title,original_language,overview,release_date,popularity,vote_average,vote_count,poster_path,backdrop_path,runtime,budget,revenue,genres,production_countries';
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      writeFileSync(csvPath, `${header}\n1,Film,Film,,,,,,,,,,,,,\n`);
      createProgram().parse(['--path', databasePath, 'add-movies', csvPath], {
        from: 'user',
      });
      expect(log).toHaveBeenLastCalledWith(
        `Imported 1 movie into ${databasePath}`,
      );

      writeFileSync(
        csvPath,
        `${header}\n1,Film,Film,,,,,,,,,,,,,\n2,Autre,Other,,,,,,,,,,,,,\n`,
      );
      createProgram().parse(['--path', databasePath, 'add-movies', csvPath], {
        from: 'user',
      });
      expect(log).toHaveBeenLastCalledWith(
        `Imported 2 movies into ${databasePath}`,
      );
    } finally {
      log.mockRestore();
    }
  });

  it('validates the movies CSV before creating the database', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const csvPath = join(temporaryDirectory, 'movies.csv');
    const databasePath = join(temporaryDirectory, 'not-created.sqlite');
    writeFileSync(csvPath, 'id,title\n1,Film\n');

    expect(() => addMoviesFromCsv(csvPath, databasePath)).toThrow(
      'Movies CSV header must contain exactly',
    );
    expect(existsSync(databasePath)).toBe(false);
  });

  it('closes the database and imports nothing when a genre is unknown', () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'backend-cli-'));
    const databasePath = join(temporaryDirectory, 'movies.sqlite');

    expect(() => addMoviesFromCsv(sampleMoviesCsvPath, databasePath)).toThrow(
      'import genres before movies',
    );
    rmSync(databasePath);
    expect(existsSync(databasePath)).toBe(false);
  });
});
