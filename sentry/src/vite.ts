import { sentryVitePlugin } from '@sentry/vite-plugin';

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
