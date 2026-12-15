import { createReport, type CaughtError } from '@ampatspell/tiny-server/errors';
import { onError as appOnError } from 'virtual:tiny/config';

/** The app's `onError`, from `src/tiny/config.ts`: for the server's services, and the backend's own reports. */
export const onError = (caught: CaughtError) => {
  return appOnError?.(caught);
};

/** Logs an error the backend caught, on the server or in the browser, then gives it to the app's `onError`. */
export const report = createReport(onError);
