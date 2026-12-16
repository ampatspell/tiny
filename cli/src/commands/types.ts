import { outro } from '@clack/prompts';
import { serverTables } from '@ampatspell/tiny-server';
import fs from 'node:fs';
import path from 'node:path';
import type { ViteDevServer } from 'vite';
import { openAppDatabase, withApp } from '../app.js';
import { formatApp } from '../format.js';
import { DATABASE_FILE } from '../paths.js';

/**
 * The server's types (generated in `@ampatspell/tiny-server`, re-exported by `@ampatspell/tiny`, a dependency
 * of apps); the app's extend them.
 */
const SERVER_TYPES = '@ampatspell/tiny/database';

/**
 * Generates Kysely types for the app's own tables into `src/tiny/database.ts`: migrates the
 * app's database, then generates types for it, leaving out the server's tables. The app's `DB`
 * extends the server's, from `@ampatspell/tiny/database`. `src/tiny/tiny.d.ts` (`tiny generate bootstrap`) registers
 * it, typing `createTiny()`'s `database.db`. Then formats the app.
 */
export const types = async () => {
  const out = await withApp(writeAppTypes);
  await formatApp(process.cwd());
  outro(`Generated ${path.relative(process.cwd(), out)}`);
};

/** Migrates the app's database and writes its tables' types (`tiny types`); resolves to the file written. */
export const writeAppTypes = async (vite: ViteDevServer) => {
  const database = await openAppDatabase(vite);
  let code;
  try {
    // Only the app's tables: its `DB` extends the server's
    code = await database.generateTypes({ exclude: await serverTables(), extends: SERVER_TYPES });
  } finally {
    await database.close();
  }
  const out = path.join(vite.config.root, DATABASE_FILE);
  fs.writeFileSync(out, code);
  return out;
};
