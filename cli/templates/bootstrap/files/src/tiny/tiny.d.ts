// Registers what the app defines in `src/tiny` with tiny's backend. Copied by `tiny generate bootstrap`: don't edit,
// rerunning it replaces this. It follows changes to those files by itself.

// The backend's own declarations (`Tiny`, `locals.database`, …), which these fill in
import type {} from '@ampatspell/tiny';
import type {} from '@ampatspell/tiny/server';

declare global {
  namespace Tiny {
    interface Register {
      /** `createTiny()`'s `database.db`: the app's tables and the server's. */
      db: import('./database').DB;
      /** `Tiny.Role`, `Tiny.Events`, `Tiny.Thumbnail` and `Tiny.Emails`: what it defines. */
      config: typeof import('./config').default;
      /** `server` from `@ampatspell/tiny/server`: this module's exports. */
      server: typeof import('./server');
    }
  }
}
