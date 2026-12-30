import { isHttpError, type HttpError } from '@sveltejs/kit';

/**
 * The `code`s of the errors the backend and apps reject with on purpose, for the client to tell them apart without
 * reading their messages:
 *
 *   error(404, 'Not found', { code: ErrorCode.notFound });
 */
export const ErrorCode = {
  /** 400: a request without what it needs, or with it malformed. */
  badRequest: 'bad-request',
  /** 401: no one is signed in, or the token isn't valid. */
  notSignedIn: 'not-signed-in',
  /** 401: signing in with an email or password that isn't valid. */
  invalidCredentials: 'invalid-credentials',
  /** 403: signed in, but not allowed to. */
  forbidden: 'forbidden',
  /** 403: signing up, while the app has it closed (`signUp` in `src/tiny/roles.ts`). */
  signUpClosed: 'sign-up-closed',
  /** 403: signed in as another user than the one it is for (`assertId`). */
  userMismatch: 'user-mismatch',
  /** 404: no such thing. */
  notFound: 'not-found',
  /** 409: an item with the id was already added, by an earlier try whose reply got lost (`assertNewId`). */
  idTaken: 'id-taken',
  /** 409: the email is already used by another user. */
  emailTaken: 'email-taken',
  /** 409: a background job can't be started again as it is: `reason` says why. */
  jobNotStarted: 'job-not-started',
  /** 429: signing in or up was tried too often, and may be again in a while. */
  tooManyAttempts: 'too-many-attempts',
  /** 502: an email couldn't be delivered: the app's `deliverEmail` threw, or it has none in production. */
  emailNotSent: 'email-not-sent',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/** An error's `code`: one of tiny's, or any of the app's own, such as `permalink-taken`. */
export type AnyErrorCode = ErrorCode | (string & {});

declare global {
  // SvelteKit's way of typing an error's body: `error(status, message, { code })`, `page.error`
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace App {
    interface Error {
      /** What kind of error it is, if it was rejected with on purpose: unexpected ones have none. */
      code?: AnyErrorCode;
      /** The text a form shows whoever edits, when it should say more than `message`. */
      reason?: string;
      /** Which of an array field's changes it's about, by its index in those sent: `handleArrayChanges` sets it. */
      index?: number;
    }
  }
}

/** Whether `body`, an error's (e.g. `page.error`), has `code`. */
export const hasErrorCode = (body: App.Error | null | undefined, code: AnyErrorCode) => {
  return body?.code === code;
};

/** Whether `error`, e.g. a rejected remote function's, is an `HttpError` with `code`. */
export const isErrorCode = (error: unknown, code: AnyErrorCode): error is HttpError => {
  return isHttpError(error) && hasErrorCode(error.body, code);
};
