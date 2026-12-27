import type { Page } from '$app/state';
import type { User } from '#lib/server/index.js';

/** What a page is checked with. */
export type ValidateOptions = {
  /** The page's URL. */
  url: Page['url'];
  /** The signed-in user, as they are now; `undefined` if no one is signed in. */
  user: User | undefined;
};

/** Whether a page shows, the sign-in form shows in its place, or that they may not see it. */
export type ValidateResolution = 'allowed' | 'sign-in' | 'denied';

/** Says whether someone may see a page. */
export type ValidateFunction = (opts: ValidateOptions) => ValidateResolution;

/** Who may see a path's pages: users with one of these roles, or `anyone`, signed in or not. */
export type ValidateRoles = readonly Tiny.Role[] | 'anyone';

/** What `path()` takes. */
export type ValidatePathOptions = {
  /**
   * Who may see its pages, besides its parent's: a child of `/_admin` for admins, with `['editor']`, is for admins and
   * editors. Its parent's if left out; `anyone` opens it to all.
   */
  roles?: ValidateRoles;
};

/** A path in the tree, as `path()` adds it. */
export type ValidatePath = {
  /** Its parent's path and this: one or more segments (`message`, `galleries/new`); a leading `/` at the top. */
  path: string;
  roles: ValidateRoles | undefined;
  children: ValidatePath[];
};

/** What `defineValidate` gives its callback. */
export type ValidateBuilders = {
  /** Adds `path`, with its pages for `roles`; `children` adds the paths under it, each relative to it. */
  path: (path: string, options?: ValidatePathOptions, children?: () => void) => void;
};

/** The tree `cb` adds with `path()`: each call adds to the path whose `children` is running, or to the top. */
const buildTree = (cb: (builders: ValidateBuilders) => void): ValidatePath[] => {
  const root: ValidatePath[] = [];
  let current = root;
  const path: ValidateBuilders['path'] = (path, options = {}, children) => {
    const node: ValidatePath = { path, roles: options.roles, children: [] };
    current.push(node);
    if (children) {
      const parent = current;
      current = node.children;
      try {
        children();
      } finally {
        current = parent;
      }
    }
  };
  cb({ path });
  return root;
};

/** A path's segments, without empty ones: `/_admin/` → `['_admin']`. */
const segmentsOf = (path: string) => {
  return path.split('/').filter((segment) => segment.length > 0);
};

/** A path's roles: its own and its parent's, which it can't take away; `anyone` if either is. */
const rolesFor = (own: ValidateRoles | undefined, parent: ValidateRoles | undefined): ValidateRoles | undefined => {
  if (own === undefined || parent === undefined) {
    return own ?? parent;
  }
  if (own === 'anyone' || parent === 'anyone') {
    return 'anyone';
  }
  return [...new Set([...parent, ...own])];
};

/** A path from the tree, with its full path's segments and the roles it has, its own and inherited. */
type Rule = { segments: string[]; roles: ValidateRoles | undefined };

/** The tree's paths, each with its full path and roles. */
const flatten = (paths: ValidatePath[], parent: Rule): Rule[] => {
  return paths.flatMap((node) => {
    const rule = {
      segments: [...parent.segments, ...segmentsOf(node.path)],
      roles: rolesFor(node.roles, parent.roles),
    };
    return [rule, ...flatten(node.children, rule)];
  });
};

/** Whether `segments`, a page's, are `rule`'s path or under it, segment by segment. */
const isUnder = (segments: string[], rule: Rule) => {
  return rule.segments.every((segment, index) => segments[index] === segment);
};

const resolve = (roles: ValidateRoles, user: User | undefined): ValidateResolution => {
  if (roles === 'anyone') {
    return 'allowed';
  }
  if (!user) {
    return 'sign-in';
  }
  if (!roles.includes(user.role)) {
    return 'denied';
  }
  return 'allowed';
};

/**
 * Who may see which pages: asked on each navigation, and when the signed-in user changes. The default export of
 * `src/tiny/validate.ts`, a tree of paths, each relative to its parent:
 *
 *   export default defineValidate(({ path }) => {
 *     path('/_admin', { roles: ['admin'] }, () => {
 *       path('message', { roles: ['editor'] });
 *     });
 *     path('/foobar', { roles: ['foobar'] });
 *   });
 *
 * A page is for the roles of the deepest path it is under (`/_admin/message/1` → `message`'), whole segments only
 * (`/_admin` isn't `/_admins`): its own and its parent's, so `message` is for admins and editors. Pages under none, or
 * under paths without roles, are for anyone.
 * `tiny generate bootstrap` copies the CLI's template. Without it, `defaultValidate`.
 */
export const defineValidate = (cb: (builders: ValidateBuilders) => void): ValidateFunction => {
  // Deepest first, so the first a page is under decides
  const rules = flatten(buildTree(cb), { segments: [], roles: undefined }).sort((a, b) => {
    return b.segments.length - a.segments.length;
  });
  const seen = new Set<string>();
  for (const rule of rules) {
    const path = `/${rule.segments.join('/')}`;
    if (seen.has(path)) {
      throw new Error(`[tiny] Validate path '${path}' is defined more than once`);
    }
    seen.add(path);
  }
  return ({ url, user }) => {
    const segments = segmentsOf(url.pathname);
    const rule = rules.find((rule) => isUnder(segments, rule));
    return resolve(rule?.roles ?? 'anyone', user);
  };
};

/**
 * Without the app's `src/tiny/validate.ts`: the backend's pages, under `/_admin`, are for admins; the app's for anyone.
 *
 * @internal
 */
export const defaultValidate: ValidateFunction = defineValidate(({ path }) => {
  path('/_admin', { roles: ['admin'] });
});
