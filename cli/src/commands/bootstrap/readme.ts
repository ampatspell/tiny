import { log } from '@clack/prompts';
import fs from 'node:fs';
import path from 'node:path';
import type { BootstrapStep } from './step.js';

const FILE = 'README.md';

/** The first line of the README `npx sv create` writes: that one is replaced, any other is the app's own. */
const SV_DEFAULT = '# sv';

/** What tiny is, where its parts are in the app, its commands and the DevTools. */
const CONTENT = [
  '# tiny',
  '',
  'This app embeds tiny: a backend with an admin UI at `/_admin`, a SQLite database and file uploads. It is set up by',
  '`tiny()` from `@tiny/vite` in `vite.config.ts`; what the app adds to it lives in `src/tiny`.',
  '',
  '## src/tiny',
  '',
  '- `resources.ts`: what the admin edits (`defineResources()`), each resource with its icon, loads and editors',
  "- `resources/`: those resources' components and remote functions (`getDatabase()` from `@tiny/backend/server`)",
  "- `migrations/`: the app's database migrations, run as it starts (`npx tiny migration <description>` adds one)",
  "- `database.ts`: the app's tables' types, written by `npx tiny types`",
  '- `thumbnails.ts`: the thumbnails made of each image uploaded',
  "- `roles.ts`: users' roles besides the default ones (`visitor` and `admin`)",
  '- `validate.ts`: who may see which pages (`defineValidate()`, a tree of paths and their roles); by default, `/_admin` is for admins',
  "- `tiny.d.ts`: registers these with the backend (generated; don't edit)",
  '',
  'The database and files are in `.tiny`, kept out of git: `npx tiny bootstrap` adds it to `.gitignore`.',
  '',
  '## Commands',
  '',
  '`npx tiny` picks one from a menu; `npx tiny <command>` runs one, and `npx tiny <command> --help` tells about it.',
  '',
  "- `bootstrap`: add tiny's defaults to the app (safe to rerun)",
  '- `migration <description>`: add a migration',
  '- `migrate`: run pending migrations',
  "- `types`: generate the app's tables' types into `src/tiny/database.ts`",
  '- `db`: open the database in litecli (uvx) or sqlite3',
  "- `purge`: delete the app's data (`.tiny`)",
  '- `scaffolds [name]`: add a section (messages, galleries, users, …) from GitHub',
  '',
  '## DevTools',
  '',
  'In `vite dev`, the app has Svelte DevTools in the Vite DevTools dock. Its icon starts hidden:',
  '',
  '- **Shift+Option+D** (Shift+Alt+D off macOS) shows the dock, and it stays shown in that browser. The first time, it',
  '  asks for the one-time code the dev server prints in the terminal.',
  '- **Option+X** (Alt+X), held, is the Svelte Inspector: click an element to open its component in the editor. It',
  '  works with the dock hidden, once the browser has entered the code.',
  '',
  '`tiny({ devtools: false })` turns them off.',
  '',
].join('\n');

/** Writes the app's `README.md` about tiny, if it has none or has `npx sv create`'s; any other is kept. */
export const readme: BootstrapStep = {
  run: (root) => {
    const file = path.join(root, FILE);
    const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined;
    if (existing !== undefined && existing.split('\n', 1)[0].trim() !== SV_DEFAULT) {
      log.step(`Kept ${FILE}`);
      return;
    }
    fs.writeFileSync(file, CONTENT);
    log.step(`${existing === undefined ? 'Created' : 'Replaced'} ${FILE}`);
  },
};
