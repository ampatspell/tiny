// Generates package.json "exports" from the modules public.ts lists, matching svelte-package output in dist.
//
//   index.ts            -> "."               dist/index.js
//   foo.ts              -> "./foo"           dist/foo.js
//   foo.svelte.ts       -> "./foo.svelte"    dist/foo.svelte.js
//   Foo.svelte          -> "./Foo.svelte"    dist/Foo.svelte
//   dir/index.ts        -> "./dir"           dist/dir/index.js
//   foo.scss            -> "./foo.scss"      dist/foo.scss
//
// Fails if one that's listed has no file in src/lib.
// Added: "./vite/client" -> vite-client.d.ts, the Vite plugin's ambient types.
//
// Usage: node scripts/exports.ts [--check | --watch]

import { readdirSync, readFileSync, watch, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { folders, modules } from './public.ts';

type Entry = { [condition: string]: string };

const root = join(import.meta.dirname, '..');
const lib = join(root, 'src/lib');
const pkgPath = join(root, 'package.json');
const check = process.argv.includes('--check');
const watching = process.argv.includes('--watch');

const generate = () => {
  const files = readdirSync(lib, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => relative(lib, join(d.parentPath, d.name)).split(sep).join('/'))
    .filter((p) => !/\.(d|test|spec)\.ts$/.test(p))
    .filter((p) => p.endsWith('.ts') || p.endsWith('.svelte') || p.endsWith('.scss'));

  const toKey = (base: string) => {
    const key = base === 'index' ? '' : base.replace(/\/index$/, '');
    return key ? `./${key}` : '.';
  };

  const entries = new Map<string, Entry>();

  for (const file of files) {
    let key: string;
    let entry: Entry;
    if (file.endsWith('.scss')) {
      key = `./${file}`;
      entry = {
        default: `./dist/${file}`,
      };
    } else if (file.endsWith('.svelte')) {
      key = `./${file}`;
      entry = {
        types: `./dist/${file}.d.ts`,
        svelte: `./dist/${file}`,
      };
    } else {
      const base = file.slice(0, -'.ts'.length);
      key = toKey(base);
      entry = {
        types: `./dist/${base}.d.ts`,
        default: `./dist/${base}.js`,
      };
    }
    const existing = entries.get(key);
    if (existing) {
      throw new Error(`Export "${key}" is produced by more than one file (${file})`);
    }
    entries.set(key, entry);
  }

  const missing = modules.filter((key) => !entries.has(key));
  if (missing.length) {
    throw new Error(`Listed in scripts/public.ts, but not in src/lib: ${missing.join(', ')}`);
  }

  const isPublic = (key: string) => {
    return modules.includes(key) || folders.some((folder) => key.startsWith(folder));
  };
  const sorted = [...entries.keys()]
    .filter(isPublic)
    .sort((a, b) => (a === '.' ? -1 : b === '.' ? 1 : a.localeCompare(b)));

  const exports: Record<string, Entry | string> = {};
  for (const key of sorted) {
    exports[key] = entries.get(key)!;
  }
  // The Vite plugin's ambient types, next to its re-export (`vite.ts`); a `.d.ts` outside src/lib
  exports['./vite/client'] = { types: './vite-client.d.ts' };
  exports['./package.json'] = './package.json';

  const source = readFileSync(pkgPath, 'utf8');
  const pkg = JSON.parse(source);
  pkg.exports = exports;
  const next = `${JSON.stringify(pkg, null, 2)}\n`;

  if (next === source) {
    if (!watching) {
      console.log('exports: up to date');
    }
  } else if (check) {
    console.error('exports: package.json is out of date, run `npm run exports`');
    process.exit(1);
  } else {
    writeFileSync(pkgPath, next);
    console.log(`exports: wrote ${sorted.length} entries`);
  }
};

generate();

if (watching) {
  // Only files being added, removed or renamed change the exports; debounce bursts (e.g. a folder move)
  let timer: ReturnType<typeof setTimeout> | undefined;
  watch(lib, { recursive: true }, (event) => {
    if (event !== 'rename') {
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        generate();
      } catch (error) {
        console.error(`exports: ${(error as Error).message}`);
      }
    }, 100);
  });
  console.log('exports: watching src/lib');
}
