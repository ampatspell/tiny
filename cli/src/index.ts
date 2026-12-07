import { cancel, intro, isCancel, log, outro, select } from '@clack/prompts';
import { createTinyServer, databaseFile, type Migration } from '@tiny/server';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createServer, type ViteDevServer } from 'vite';

interface Command {
  /** Shown next to the command in the menu. */
  hint: string;
  run(): Promise<void>;
}

const commands: Record<string, Command> = {
  migrate: { hint: 'run pending migrations', run: migrate },
  db: { hint: 'open the database in litecli (uvx) or sqlite3', run: db },
};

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
  if (name !== undefined) log.error(`Unknown command: ${name}`);
  cancel(`Usage: tiny <${Object.keys(commands).join('|')}>`);
  process.exit(1);
}
try {
  await command.run();
} catch (error) {
  log.error(error instanceof Error ? error.message : String(error));
  if (error instanceof Error && error.cause) log.error(String(error.cause));
  cancel('Failed');
  process.exit(1);
}

/** Runs the app's pending migrations, as the app does when it starts. */
async function migrate() {
  await withApp(async (vite) => {
    // The app's migrations are bundled by `@tiny/vite` (`virtual:tiny/server`)
    const { migrations } = (await vite.ssrLoadModule('virtual:tiny/server')) as {
      migrations: Record<string, Migration>;
    };
    const server = await createTinyServer({ directory: directory(vite), migrations });
    await server.db.destroy();
  });
  outro('Migrated');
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
    if (code !== 0) throw new Error(`${command} exited with ${code}`);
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
