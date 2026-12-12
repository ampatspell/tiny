/** `virtual:tiny/migrations`: the app's migrations, from its `migrations/*.ts`. For the server and the CLI. */
import dedent from 'dedent';
import { EXTENSIONS_DIR } from '../constants.js';
import { defineVirtualModule } from './define.js';

export const migrationsModule = defineVirtualModule('virtual:tiny/migrations', () => {
  // Bundled, so they are there in production too (the build has no `src/`).
  const pattern = JSON.stringify(`${EXTENSIONS_DIR}/migrations/*.ts`);
  return dedent`
    const modules = import.meta.glob(${pattern}, { eager: true });
    /** The app's migrations, keyed by file name without extension. */
    export const migrations = Object.fromEntries(
      Object.entries(modules).map(([file, migration]) => [file.slice(file.lastIndexOf('/') + 1, -'.ts'.length), migration]),
    );
  `;
});
