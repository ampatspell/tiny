import { defineEnvVars } from '@sveltejs/kit/env';

/** `undefined` for a variable that isn't set, or is empty: an optional one. */
const optional = (value: string | undefined) => value || undefined;

// The app's environment variables, from `.env` in dev and the environment where it runs: SvelteKit's
// `$app/env/private` and `$app/env/public` have each, validated as the app starts
export const variables = defineEnvVars({
  RESEND_API_KEY: {
    description: "Resend's API key, which `src/tiny/server.ts` sends emails with",
    schema: optional,
  },
  EMAIL_FROM: {
    description: 'Who emails are from, such as `App <hello@example.com>`',
    schema: optional,
  },
});
