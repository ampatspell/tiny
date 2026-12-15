import { defineEnvVars } from '@sveltejs/kit/env';

/** `undefined` for a variable that isn't set, or is empty: an optional one. */
const optional = (value: string | undefined) => value || undefined;

// The app's environment variables, from `.env` in dev and the environment where it runs: SvelteKit's
// `$app/env/private` has each, validated as the app starts
export const variables = defineEnvVars({
  RESEND_API_KEY: {
    description: "Resend's API key, which `src/tiny/server.ts` sends emails with: in dev, they're logged without it",
    schema: optional,
  },
  EMAIL_FROM: {
    description: 'Who emails are from, such as `App <hello@example.com>`: in dev, they are logged without it',
    schema: optional,
  },
  SENTRY_DSN: {
    description:
      "The DSN `src/tiny/errors.ts` reports errors to, Sentry's or rustrak's: they're only logged without it. Public, " +
      'as the browser reports with it too',
    public: true,
    schema: optional,
  },
});
