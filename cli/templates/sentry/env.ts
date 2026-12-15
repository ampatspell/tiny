import { defineEnvVars } from '@sveltejs/kit/env';

/** `undefined` for a variable that isn't set, or is empty: an optional one. */
const optional = (value: string | undefined) => value || undefined;

// The app's environment variables, from `.env` in dev and the environment where it runs: SvelteKit's
// `$app/env/private` and `$app/env/public` have each, validated as the app starts
export const variables = defineEnvVars({
  SENTRY_DSN: {
    description:
      "The DSN `src/tiny/errors.ts` reports errors to, Sentry's or rustrak's: they're only logged without it. Public, " +
      'as the browser reports with it too',
    public: true,
    schema: optional,
  },
});
