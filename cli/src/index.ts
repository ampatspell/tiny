import { cancel, intro, isCancel, log, outro, select, text } from '@clack/prompts';
import {
  addMigration,
  databaseFile,
  openDatabase,
  serverTables,
  type DatabaseService,
  type Migration,
} from '@tiny/server';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { createServer, type ViteDevServer } from 'vite';

interface Command {
  /** Shown next to the command in the menu. */
  hint: string;
  run(): Promise<void>;
}

const commands: Record<string, Command> = {
  migration: { hint: 'add a migration', run: migration },
  migrate: { hint: 'run pending migrations', run: migrate },
  types: { hint: "generate Kysely types for the app's tables", run: types },
  db: { hint: 'open the database in litecli (uvx) or sqlite3', run: db },
};

/** Where the app's migrations live (`@tiny/vite` bundles them), in the app. */
const MIGRATIONS_DIR = 'src/tiny/migrations';

/** Where `tiny types` writes the app's types, in the app. */
const TYPES_FILE = 'src/tiny/database.ts';
/** The server's types (generated in `@tiny/server`, re-exported by `@tiny/admin`, a dependency of apps); the app's extend them. */
const SERVER_TYPES = '@tiny/admin/database';
/** Where `createTiny()` is; the app's `DB` is registered with it, typing its `db`. */
const SERVER_MODULE = '@tiny/admin/server';

/** The app's database directory; the same as `createTiny()` in `@tiny/admin/server` uses. */
const directory = (vite: ViteDevServer) => path.resolve(vite.config.root, '.local');

intro('tiny');

// `tiny <command>` runs it directly; plain `tiny` asks.
let name = process.argv[2];
if (name === undefined && process.stdin.isTTY) {
  const choice = await select({
    message: 'Command',
    options: Object.entries(commands).map(([value, { hint }]) => ({ value, label: value, hint })),
  });
  if (isCancel(choice)) {
    cancel('Cancelled');
    process.exit(0);
  }
  name = choice;
}

const command = name !== undefined && Object.hasOwn(commands, name) ? commands[name] : undefined;
if (!command) {
  if (name !== undefined) {
    log.error(`Unknown command: ${name}`);
  }
  cancel(`Usage: tiny <${Object.keys(commands).join('|')}>`);
  process.exit(1);
}
try {
  await command.run();
} catch (error) {
  log.error(error instanceof Error ? error.message : String(error));
  if (error instanceof Error && error.cause) {
    log.error(String(error.cause));
  }
  cancel('Failed');
  process.exit(1);
}

/** Runs the app's pending migrations, as the app does when it starts. */
async function migrate() {
  await withApp(async (vite) => (await openApp(vite)).close());
  outro('Migrated');
}

/**
 * Adds an app migration, `src/tiny/migrations/<timestamp>_<description>.ts`: the description
 * from `tiny migration <description>`, or asked for.
 */
async function migration() {
  let description = process.argv.slice(3).join(' ');
  if (!description && process.stdin.isTTY) {
    const answer = await text({ message: 'Description', placeholder: 'create posts' });
    if (isCancel(answer)) {
      cancel('Cancelled');
      process.exit(0);
    }
    description = answer;
  }
  if (!description.trim()) {
    throw new Error('A description is required: tiny migration <description>');
  }
  const file = await withApp(async (vite) => addMigration(path.join(vite.config.root, MIGRATIONS_DIR), description));
  outro(`Created ${path.relative(process.cwd(), file)}`);
}

/** Opens the app's database (`.local`) with its migrations, and runs those pending. */
async function openApp(vite: ViteDevServer): Promise<DatabaseService> {
  // The app's migrations are bundled by `@tiny/vite` (`virtual:tiny/server`)
  const { migrations } = (await vite.ssrLoadModule('virtual:tiny/server')) as {
    migrations: Record<string, Migration>;
  };
  return openDatabase({ directory: directory(vite), migrations, log: log.step });
}

/**
 * Generates Kysely types for the app's own tables into `src/tiny/database.ts`: migrates the
 * app's database, then runs kysely-codegen on it, leaving out the server's tables. The app's
 * `DB` extends the server's, from `@tiny/admin/database`.
 */
async function types() {
  const out = await withApp(async (vite) => {
    const database = await openApp(vite);
    let code;
    try {
      // Only the app's tables: its `DB` extends the server's
      code = await database.generateTypes({ exclude: await serverTables(), extends: SERVER_TYPES });
    } finally {
      await database.close();
    }
    const out = path.join(vite.config.root, TYPES_FILE);
    fs.writeFileSync(
      out,
      code +
        [
          '',
          "// `createTiny()`'s `db` is a `Kysely<DB>`; the import lets the module be augmented",
          `import type {} from '${SERVER_MODULE}';`,
          '',
          `declare module '${SERVER_MODULE}' {`,
          '  interface Register {',
          '    db: DB;',
          '  }',
          '}',
          '',
        ].join('\n'),
    );

    // In the app's style, if it uses prettier
    try {
      const appRequire = createRequire(path.join(vite.config.root, 'package.json'));
      const prettier = path.join(appRequire.resolve('prettier/package.json'), '../bin/prettier.cjs');
      execFileSync(process.execPath, [prettier, '--write', '--log-level=warn', out], { stdio: 'inherit' });
    } catch {
      // no prettier: leave it as generated
    }
    return out;
  });
  outro(`Generated ${path.relative(process.cwd(), out)}`);
}

/**
 * Opens the app's database in litecli, run through `uvx` (no install needed), or in `sqlite3`
 * where there is no `uvx`.
 */
async function db() {
  const file = await withApp(async (vite) => databaseFile(directory(vite)));
  if (!fs.existsSync(file)) {
    throw new Error(`No database at ${file} yet: run \`tiny migrate\` or start the app`);
  }

  // Relative, so the shells' prompts show `.local/database.sqlite`, not the whole path
  const relative = path.relative(process.cwd(), file);
  const shells: [command: string, args: string[]][] = [
    ['uvx', ['litecli', relative]],
    ['sqlite3', [relative]],
  ];
  for (const [command, args] of shells) {
    const code = await interactive(command, args);
    if (code === undefined) {
      log.warn(`\`${command}\` not found`);
      continue;
    }
    if (code !== 0) {
      throw new Error(`${command} exited with ${code}`);
    }
    outro('Closed');
    return;
  }
  throw new Error('Install uv to open the database in litecli: https://docs.astral.sh/uv/');
}

/**
 * Runs a command that owns the terminal until it exits. Resolves with its exit code, or
 * `undefined` if the command isn't installed.
 */
async function interactive(command: string, args: string[]) {
  // Ctrl-C is for the command, not for us.
  const ignore = () => {};
  process.on('SIGINT', ignore);
  try {
    return await new Promise<number | null | undefined>((resolve, reject) => {
      spawn(command, args, { stdio: 'inherit' })
        .on('error', (error: NodeJS.ErrnoException) => (error.code === 'ENOENT' ? resolve(undefined) : reject(error)))
        .on('exit', resolve);
    });
  } finally {
    process.off('SIGINT', ignore);
  }
}

/**
 * Loads the app in the working directory through its own Vite config (nothing listens),
 * checking that it is a tiny app: one that uses the `tiny()` plugin from `@tiny/vite`.
 */
async function withApp<T>(fn: (vite: ViteDevServer) => Promise<T>): Promise<T> {
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'error',
  });
  try {
    if (!vite.config.plugins.some((plugin) => plugin.name === 'tiny')) {
      throw new Error(
        `${vite.config.root} is not a tiny app: ` +
          (vite.config.configFile
            ? `${path.relative(vite.config.root, vite.config.configFile)} doesn't use \`tiny()\` from @tiny/vite`
            : 'no vite.config found'),
      );
    }
    return await fn(vite);
  } finally {
    await vite.close();
  }
}
