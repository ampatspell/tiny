// Generates Kysely types for the server's tables (`@tiny/server` migrations) into
// src/lib/database.ts, exported as `@tiny/admin/database`.
//
// Usage: node scripts/types.ts

import { createTinyServer, databaseFile } from '@tiny/server';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const out = join(root, 'src/lib/database.ts');

// A scratch database with only the server's migrations
const directory = mkdtempSync(join(tmpdir(), 'tiny-types-'));
try {
  const server = await createTinyServer({ directory, migrations: {}, log: () => {} });
  await server.db.destroy();

  const require = createRequire(import.meta.url);
  const bin = join(require.resolve('kysely-codegen/package.json'), '../dist/cli/bin.js');
  execFileSync(
    process.execPath,
    [
      bin,
      '--dialect=sqlite',
      `--url=${databaseFile(directory)}`,
      `--out-file=${out}`,
      '--exclude-pattern=kysely_migration*',
    ],
    { stdio: 'inherit' },
  );
  // In the repo's style
  const prettier = join(require.resolve('prettier/package.json'), '../bin/prettier.cjs');
  execFileSync(process.execPath, [prettier, '--write', '--log-level=warn', out], { stdio: 'inherit' });
} finally {
  rmSync(directory, { recursive: true, force: true });
}
