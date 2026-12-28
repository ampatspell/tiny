import { sentryVitePlugin } from '@sentry/vite-plugin';
import { loadEnv } from 'vite';

/** Where `sentrySourceMaps()` uploads the build's source maps: each optional, as an environment variable. */
export type SentrySourceMapsOptions = {
  /** The server that takes them: rustrak's, or `https://sentry.io`. The DSN doesn't say where they go. */
  url: string | undefined;
  /** An API token of that server: in rustrak, from Settings → API Tokens. */
  authToken: string | undefined;
  /** The project's slug or numeric id, which must exist. */
  project: string | undefined;
  /** The organization's slug: rustrak, which has none, takes any. @default 'tiny' */
  org?: string;
};

/**
 * `sentrySourceMaps()`' options, from `SENTRY_URL`, `SENTRY_AUTH_TOKEN` and `SENTRY_PROJECT`: in the environment the app
 * builds in, or the `.env` files Vite reads for `mode`, such as `production`, in the folder it's run in. One that isn't
 * set is `undefined`.
 */
export const loadSentryEnv = (mode: string): SentrySourceMapsOptions => {
  const { SENTRY_URL, SENTRY_AUTH_TOKEN, SENTRY_PROJECT } = loadEnv(mode, process.cwd(), 'SENTRY_');
  return {
    url: SENTRY_URL,
    authToken: SENTRY_AUTH_TOKEN,
    project: SENTRY_PROJECT,
  };
};

/**
 * Vite's plugins that upload a production build's source maps, so that a reported error's stack trace shows the
 * app's code: none, so nothing is uploaded, without `url`, `authToken` or `project`. Matched by the debug ids it
 * injects into the build, not by release. It turns hidden source maps on, and removes them once uploaded.
 */
export const sentrySourceMaps = ({
  url,
  authToken,
  project,
  org = 'tiny',
}: SentrySourceMapsOptions): ReturnType<typeof sentryVitePlugin> => {
  if (!url || !authToken || !project) {
    return [];
  }
  return sentryVitePlugin({ url, authToken, project, org, telemetry: false });
};

/**
 * Vite's plugins that upload a production build's source maps, as `sentrySourceMaps()`, with `SENTRY_URL`,
 * `SENTRY_AUTH_TOKEN` and `SENTRY_PROJECT` from the environment or `mode`'s `.env` files. Without all three, none.
 */
export const sentry = (mode: string): ReturnType<typeof sentryVitePlugin> => {
  return sentrySourceMaps(loadSentryEnv(mode));
};
