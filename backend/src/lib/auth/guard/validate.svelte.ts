import type { Page } from '$app/state';
import type { User } from '#lib/server/index.js';

export type ValidateOptions = {
  url: Page['url'];
  /** The signed-in user, as they are now; `undefined` if no one is signed in. */
  user: User | undefined;
};

export type ValidateResolution = 'allowed' | 'sign-in' | 'denied';

export type ValidateFunction = (opts: ValidateOptions) => ValidateResolution;

/**
 * Pages under `prefix` are for users with one of `roles`: anyone else is asked to sign in, or denied:
 *
 *   validatePrefix({ prefix: '/backend', roles: ['admin', 'editor'] })
 */
export const validatePrefix = ({ prefix, roles }: { prefix: string; roles: readonly Tiny.Role[] }) => {
  return (opts: ValidateOptions): ValidateResolution => {
    if (!opts.url.pathname.startsWith(prefix)) {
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
