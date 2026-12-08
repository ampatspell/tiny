import { outro } from '@clack/prompts';
import { serverTables } from '@tiny/server';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { openAppDatabase, withApp } from '../app.js';

/** Where `tiny types` writes the app's types, in the app. */
const TYPES_FILE = 'src/tiny/database.ts';
/**
 * The server's types (generated in `@tiny/server`, re-exported by `@tiny/admin`, a dependency
 * of apps); the app's extend them.
 */
const SERVER_TYPES = '@tiny/admin/database';
/** Where `createTiny()` is; the app's `DB` is registered with it, typing its `database.db`. */
const SERVER_MODULE = '@tiny/admin/server';

/**
 * Generates Kysely types for the app's own tables into `src/tiny/database.ts`: migrates the
 * app's database, then generates types for it, leaving out the server's tables. The app's `DB`
 * extends the server's, from `@tiny/admin/database`, and is registered with `createTiny()`.
 */
export async function types() {
  const out = await withApp(async (vite) => {
    const database = await openAppDatabase(vite);
    let code;
    try {
      // Only the app's tables: its `DB` extends the server's
      code = await database.generateTypes({ exclude: await serverTables(), extends: SERVER_TYPES });
    } finally {
      await database.close();
    }
    const out = path.join(vite.config.root, TYPES_FILE);
    fs.writeFileSync(out, code + register());
    format(vite.config.root, out);
    return out;
  });
  outro(`Generated ${path.relative(process.cwd(), out)}`);
}

/** Registers the app's `DB` with `createTiny()`, typing its `database.db`. */
function register() {
  return [
    '',
    "// `createTiny()`'s `database.db` is a `Kysely<DB>`; the import lets the module be augmented",
    `import type {} from '${SERVER_MODULE}';`,
    '',
    `declare module '${SERVER_MODULE}' {`,
    '  interface Register {',
    '    db: DB;',
    '  }',
    '}',
    '',
  ].join('\n');
}

/** Formats `file` in the app's style, if it uses prettier; else leaves it as generated. */
function format(root: string, file: string) {
  let prettier;
  try {
    const require = createRequire(path.join(root, 'package.json'));
    prettier = path.join(require.resolve('prettier/package.json'), '../bin/prettier.cjs');
  } catch {
    return;
  }
  execFileSync(process.execPath, [prettier, '--write', '--log-level=warn', file], { stdio: 'inherit' });
}
