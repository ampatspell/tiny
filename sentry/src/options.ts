/** What `reportToSentry()` reports with: the DSN optional, as an environment variable that may not be set. */
export type SentryOptions = {
  /** The project's DSN, from Sentry or a server that takes its events, such as rustrak. */
  dsn: string | undefined;
  /** Where the app runs, such as `production` or `development`: each event is tagged with it. @default 'production' */
  environment?: string;
  /** The app's version, such as its commit: each event is tagged with it. */
  release?: string;
};

/** An error tiny caught and logged: what `onError` in the app's `src/tiny/errors.ts` is given. */
export type SentryCaughtError = {
  /** What failed, as logged: `Deleting unused files failed`. */
  message: string;
  /** What was thrown. */
  error: unknown;
  /** What it failed for, such as `{ fileId }`: the event's tags. */
  context?: Record<string, string>;
};
