// Warns of remote functions anyone can call, and in the build, which knows where each is used, of those marked wrong and
// of pages that fail for some who may see them.
import type { Rolldown } from 'vite';
import { readAsserts, type Admits, type FloatingAssert, type Remote } from './remotes.js';
import { createRemoteUses, type Uses } from './remote-uses.js';
import { createViewers, type Viewer } from './remote-viewers.js';
import { run } from './utils.js';

/** Says a warning. */
type Warn = (message: string) => void;

/** What to start a remote function with. */
const ASSERT_HELP =
  "start it with `await assertRole('admin')`, or the roles it's for, from `@ampatspell/tiny/server`, or with a function " +
  'of your own that does, named `assert…`';

/** `items` as a sentence has them: `a`, `a and b`, `a, b and c`. */
const listOf = (items: string[], word = 'and') => {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}`;
};

/** That `floating` stops no one. */
const floatingMessage = ({ name }: FloatingAssert) => {
  return (
    `${name}() isn't awaited, so it stops no one: what follows runs for anyone, and when it rejects, it can end the ` +
    `server. Write \`await ${name}(…)\`.`
  );
};

/** That anyone can call `name`, and what to do, by where it's used, if that's known. */
const unassertedMessage = ({ name }: Remote, uses?: Uses) => {
  const anyone = `Anyone can call ${name}(), signed in or not`;
  if (uses && uses.routes.length > 0) {
    const routes = listOf(uses.routes.map((route) => route.name));
    return `${anyone}. It's used on ${routes}: if it is meant for anyone, say so with \`@public\` in the comment above it. Else ${ASSERT_HELP}.`;
  }
  if (uses?.isInAdmin) {
    return `${anyone}, but only the admin uses it: ${ASSERT_HELP}.`;
  }
  return `${anyone}: ${ASSERT_HELP}. If it is meant for anyone, say so with \`@public\` in the comment above it.`;
};

/** Whether a remote function that `admits` lets `viewer` in, as far as its asserts tell. */
const isAdmitted = ({ signedIn, roles }: Admits, viewer: Viewer) => {
  if (viewer === undefined) {
    return !signedIn;
  }
  return !roles || roles.includes(viewer);
};

/** `viewers` as a sentence has them. */
const describeViewers = (viewers: Viewer[]) => {
  const roles = viewers.filter((viewer) => viewer !== undefined).map((role) => `\`${role}\``);
  return listOf([...(viewers.includes(undefined) ? ['anyone not signed in'] : []), ...roles]);
};

/**
 * What's wrong with how `remote` is used: marked `@public` where only the admin uses it, or a query on a page that some
 * it rejects may see. `undefined` if nothing is.
 */
const usesMessage = (remote: Remote, uses: Uses, viewersOf: ((pathname: string) => Viewer[]) | undefined) => {
  const { name, maker, admits } = remote;
  if (remote.isPublic && uses.isInAdmin && uses.routes.length === 0) {
    const marked = `${name}() is marked \`@public\`, but only the admin uses it`;
    if (remote.isAsserted) {
      return `${marked}, and it asserts who calls it: take \`@public\` out.`;
    }
    return `${marked}, and anyone can call it: take \`@public\` out, and ${ASSERT_HELP}.`;
  }
  // A command or a form runs when someone asks it to, not as the page loads
  if (maker !== 'query' || remote.isGuarded || !viewersOf) {
    return undefined;
  }
  const rejecting = uses.routes.flatMap((route) => {
    const rejected = viewersOf(route.pathname).filter((viewer) => !isAdmitted(admits, viewer));
    return rejected.length > 0 ? [{ route: route.name, rejected }] : [];
  });
  if (rejecting.length === 0) {
    return undefined;
  }
  const admitted = admits.roles
    ? listOf(
        admits.roles.map((role) => `\`${role}\``),
        'or',
      )
    : 'someone signed in';
  const pages = rejecting.map(({ route, rejected }) => `${route} for ${describeViewers(rejected)}`);
  return (
    `${name}() is only for ${admitted}, but used on pages others may see, where it rejects: ${pages.join('; ')}. ` +
    'Let only those it is for see the page, in `src/tiny/validate.ts`, or use a query meant for the others too. If the ' +
    'page only calls it for those it is for, say so with `@guarded` in the comment above it.'
  );
};

/** Checks the server code as it's loaded, and in the build, once it's all loaded, how the remote functions are used. */
export const createRemoteWarnings = () => {
  /** By file, the problems dev warned of. */
  const warned = new Map<string, string>();
  /** By file, what the build's modules assert. */
  const built = new Map<string, ReturnType<typeof readAsserts>>();
  const uses = createRemoteUses();

  /** The remote functions of `remotes` anyone can call, by mistake; a floating assert in one is warned of instead. */
  const unassertedOf = (remotes: Remote[]) => {
    return remotes.filter(({ isAsserted, isFloating, isPublic }) => !isAsserted && !isFloating && !isPublic);
  };

  /**
   * In dev, warns of what's wrong with the module `id`: once, until that changes, as dev loads a file again with each
   * edit of it, or of what it imports.
   */
  const check = (code: string, id: string, warn: Warn) => {
    const [file] = id.split('?');
    const { remotes, floating } = readAsserts(code, id);
    const unasserted = unassertedOf(remotes);
    const problems = [...unasserted, ...floating].map(({ name }) => name).join('\n');
    if (warned.get(file) === problems) {
      return;
    }
    warned.set(file, problems);
    for (const remote of unasserted) {
      warn(`${file}:${remote.line}\n${unassertedMessage(remote)}`);
    }
    for (const each of floating) {
      warn(`${file}:${each.line}\n${floatingMessage(each)}`);
    }
  };

  /** Forgets the last build's modules, as the next starts. */
  const start = () => {
    built.clear();
    uses.clear();
  };

  /** Keeps what the build's module `id` asserts, for `report`. */
  const collect = (code: string, id: string) => {
    built.set(id.split('?')[0], readAsserts(code, id));
  };

  /**
   * Once the build has loaded every module, warns of what's wrong with them, and with how the remote functions of the
   * app at `root` are used on its routes, in `routes`; without `routes`, only of the former.
   */
  const report = async (
    context: Rolldown.PluginContext,
    { root, routes, warn }: { root: string; routes: string | undefined; warn: Warn },
  ) => {
    const viewersOf = built.size > 0 && routes ? await createViewers(root) : undefined;
    for (const [file, { remotes, floating }] of built) {
      const unasserted = unassertedOf(remotes);
      for (const remote of remotes) {
        // Not the backend's own, which are for any app
        const used = routes && file.startsWith(`${root}/`) ? uses.find(context, routes, file, remote.name) : undefined;
        const message = run(() => {
          if (unasserted.includes(remote)) {
            return unassertedMessage(remote, used);
          }
          return used && !remote.isFloating ? usesMessage(remote, used, viewersOf) : undefined;
        });
        if (message !== undefined) {
          warn(`${file}:${remote.line}\n${message}`);
        }
      }
      for (const each of floating) {
        warn(`${file}:${each.line}\n${floatingMessage(each)}`);
      }
    }
  };

  return { check, start, collect, addUses: uses.add, report };
};
