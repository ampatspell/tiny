// Generates package.json "exports" from src/lib, matching svelte-package output in dist.
//
//   index.ts            -> "."               dist/index.js
//   foo.ts              -> "./foo"           dist/foo.js
//   foo.svelte.ts       -> "./foo.svelte"    dist/foo.svelte.js
//   Foo.svelte          -> "./Foo.svelte"    dist/Foo.svelte
//   dir/index.ts        -> "./dir"           dist/dir/index.js
//
// Skipped: *.d.ts, *.test.ts, *.spec.ts, and files or folders starting with "_".
//
// Usage: node scripts/exports.ts [--check]

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

type Entry = Record<string, string>;

const root = join(import.meta.dirname, '..');
const lib = join(root, 'src/lib');
const pkgPath = join(root, 'package.json');
const check = process.argv.includes('--check');

const files = readdirSync(lib, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => relative(lib, join(d.parentPath, d.name)).split(sep).join('/'))
  .filter((p) => !p.split('/').some((part) => part.startsWith('_')))
  .filter((p) => !/\.(d|test|spec)\.ts$/.test(p))
  .filter((p) => p.endsWith('.ts') || p.endsWith('.svelte'));

const toKey = (base: string) => {
  const key = base === 'index' ? '' : base.replace(/\/index$/, '');
  return key ? `./${key}` : '.';
};

const entries = new Map<string, Entry>();

for (const file of files) {
  let key: string;
  let entry: Entry;
  if (file.endsWith('.svelte')) {
    key = `./${file}`;
    entry = { types: `./dist/${file}.d.ts`, svelte: `./dist/${file}` };
  } else {
    const base = file.slice(0, -'.ts'.length);
    key = toKey(base);
    entry = { types: `./dist/${base}.d.ts`, default: `./dist/${base}.js` };
  }
  const existing = entries.get(key);
  if (existing) {
    throw new Error(`Export "${key}" is produced by more than one file (${file})`);
  }
  entries.set(key, entry);
}

const sorted = [...entries.keys()].sort((a, b) => (a === '.' ? -1 : b === '.' ? 1 : a.localeCompare(b)));

const exports: Record<string, Entry | string> = {};
for (const key of sorted) {
  exports[key] = entries.get(key)!;
}
exports['./package.json'] = './package.json';

const source = readFileSync(pkgPath, 'utf8');
const pkg = JSON.parse(source);
pkg.exports = exports;
const next = `${JSON.stringify(pkg, null, 2)}\n`;

if (next === source) {
  console.log('exports: up to date');
} else if (check) {
  console.error('exports: package.json is out of date, run `npm run exports`');
  process.exit(1);
} else {
  writeFileSync(pkgPath, next);
  console.log(`exports: wrote ${sorted.length} entries`);
}
