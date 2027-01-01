// Registers what the app defines in `src/tiny` with tiny's backend. Copied by `tiny generate bootstrap`: don't edit,
// rerunning it replaces this. It follows changes to those files by itself.

// The backend's own declarations (`Tiny`, `locals.database`, …), which these fill in
import type {} from '@ampatspell/tiny';
import type {} from '@ampatspell/tiny/server';

declare global {
  namespace Tiny {
    interface Register {
      /** `getTiny()`'s `database.db`: the app's tables and the server's. */
      db: import('./database').DB;
      /** `Tiny.Thumbnail`: `original` and these thumbnails' names. */
      thumbnails: typeof import('./thumbnails').default;
      /** `Tiny.Role`: the default roles and these. */
      roles: typeof import('./roles').default;
      /** `getEmails()` from `@ampatspell/tiny/server`: these emails, with their props. */
      emails: typeof import('./emails').default;
      /** `Tiny.Jobs`: these background jobs, with their props, once the app adds the file. */
      jobs: typeof import('./jobs').default;
      /** `getServer()` from `@ampatspell/tiny/server`: this module's exports. */
      server: typeof import('./server');
      /** `Tiny.Events`: tiny's events and these. */
      events: typeof import('./events').default;
      /** `Tiny.MarkdownVariant`: `default` and these variants' names. */
      markdown: typeof import('./markdown').default;
    }
  }
}
