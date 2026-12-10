import type { Page } from '$app/state';
import type { User } from '#lib/server/index.js';

export type ValidateOptions = {
  url: Page['url'];
  /** The signed-in user, as they are now; `undefined` if no one is signed in. */
  user: User | undefined;
};

export type ValidateResolution = 'allowed' | 'sign-in' | 'denied';

export type ValidateFunction = (opts: ValidateOptions) => ValidateResolution;

export type ValidatePrefixOptions = {
  /** The pages it is about: this path and those under it (`/_admin` is `/_admin` and `/_admin/…`, not `/_admins`). */
  prefix: string;
  /** Who may see them: users with one of these roles. */
  roles: readonly Tiny.Role[];
  /** Paths under `prefix`, each with those under it, left to the validators after this one. */
  except?: readonly string[];
};

/** Whether `pathname` is `prefix` or under it. */
const isUnder = (pathname: string, prefix: string) => {
  const base = prefix.endsWith('/') ? prefix.slice(0, -1) : prefix;
  return pathname === base || pathname.startsWith(`${base}/`);
};

/**
 * Pages under `prefix` are for users with one of `roles`: anyone else is asked to sign in, or denied. Those under
 * `except` are left to the validators after it:
 *
 *   validatePrefix({ prefix: '/_admin', roles: ['admin'], except: ['/_admin/messages'] }),
 *   validatePrefix({ prefix: '/_admin/messages', roles: ['admin', 'editor'] }),
 */
export const validatePrefix = ({ prefix, roles, except = [] }: ValidatePrefixOptions): ValidateFunction => {
  return (opts) => {
    const { pathname } = opts.url;
    if (!isUnder(pathname, prefix) || except.some((path) => isUnder(pathname, path))) {
      return 'allowed';
    }
    if (!opts.user) {
      return 'sign-in';
    }
    if (!roles.includes(opts.user.role)) {
      return 'denied';
    }
    return 'allowed';
  };
};

/** Without the app's `src/tiny/validate.ts`: the backend's pages, under `/_admin`, are for admins; the app's for anyone. */
export const defaultValidate: ValidateFunction = validatePrefix({ prefix: '/_admin', roles: ['admin'] });

/**
 * Asks each of `validators` in turn: the first that doesn't allow the page decides; allowed if all do.
 *
 *   validateAll([
 *     validatePrefix({ prefix: '/_admin', roles: ['admin'] }),
 *     validatePrefix({ prefix: '/foobar', roles: ['foobar'] }),
 *   ])
 */
export const validateAll = (validators: readonly ValidateFunction[]): ValidateFunction => {
  return (opts) => {
    for (const validator of validators) {
      const resolution = validator(opts);
      if (resolution !== 'allowed') {
        return resolution;
      }
    }
    return 'allowed';
  };
};

/**
 * Who may see which pages: asked on each navigation, and when the signed-in user changes. The default export of
 * `src/tiny/validate.ts`, its validators asked in turn (`validateAll()`):
 *
 *   export default defineValidate([
 *     validatePrefix({ prefix: '/_admin', roles: ['admin'] }),
 *     validatePrefix({ prefix: '/foobar', roles: ['foobar'] }),
 *   ]);
 *
 * Each is `validatePrefix()` or a function of its own, given the page's `url` and the signed-in `user`. `tiny bootstrap`
 * adds the file if there is none. Without it, `defaultValidate`.
 */
export function defineValidate(validators: readonly ValidateFunction[]): ValidateFunction {
  return validateAll(validators);
}
