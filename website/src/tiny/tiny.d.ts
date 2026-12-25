// Registers what the site defines in `src/tiny` with tiny's backend

// The backend's own declarations (`Tiny`, `locals.database`, …), which these fill in
import type {} from '@ampatspell/tiny';
import type {} from '@ampatspell/tiny/server';

declare global {
  namespace Tiny {
    interface Register {
      /** `Tiny.Role`: the default roles. */
      roles: typeof import('./roles').default;
      /** `Tiny.MarkdownVariant`: `default` and these variants' names. */
      markdown: typeof import('./markdown').default;
    }
  }
}
