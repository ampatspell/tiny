import { createReport, type CaughtError, type OnError } from '@ampatspell/tiny-server/errors';
import { getErrors } from 'virtual:tiny/errors';
import { assertHooks } from './_hooks';

/** The hooks the backend calls, on the server and in the browser, those `src/tiny/errors.ts` exports. */
type Hooks = {
  onError?: OnError;
};

/** The hooks the app's `src/tiny/errors.ts` exports: read as it's called, as that file may import the backend too. */
const getHooks = () => {
  return getErrors() as Hooks;
};

/** The app's `onError`, read when called: for the server's services, which are made before it may be there. */
export const onError = (caught: CaughtError) => {
  return getHooks().onError?.(caught);
};

/** Logs an error the backend caught, on the server or in the browser, then gives it to the app's `onError`. */
export const report = createReport(onError);

/** Throws if `src/tiny/errors.ts`'s `onError` isn't a function: called as `createTiny()` starts, once it's loaded. */
export const assertErrorsHooks = () => {
  assertHooks('errors.ts', getErrors(), ['onError'] satisfies (keyof Hooks)[]);
};
