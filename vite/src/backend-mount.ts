import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import {
  BACKEND_PACKAGE,
  BACKEND_ROUTE,
  HOOKS_EXTENSIONS,
  LAYOUT_WRAPPER,
  LIB_PREFIX,
  SERVER_HOOKS,
  SERVER_MODULE,
} from './constants.js';
import { rootLayout, routesDir, type TinyOptions } from './options.js';
import { realExists, setVirtualFiles } from './virtual-routes.js';

/** Where the backend's routes come from and where they are mirrored to. */
export interface Mount {
  /** The backend package's directory. */
  pkg: string;
  /** The backend's own `src/routes`. */
  source: string;
  /** `<routes>/_admin` in the app. */
  target: string;
}

const ROUTE_FILE = /^\+(page|layout|error|server)(@[^.]*)?(\.server)?\.(svelte|ts|js)$/;

/** The backend package's directory (real path), resolved from the host app. */
export function backendPackageDir(root: string) {
  const require = createRequire(path.join(root, 'package.json'));
  return path.dirname(require.resolve(`${BACKEND_PACKAGE}/package.json`));
}

/**
 * Registers the app's virtual files:
 * - the backend's route tree, mirrored under `<routes>/_admin/`. Each virtual file only wraps
 *   the real one, so module ids under `src/routes` stay consistent for SvelteKit while the
 *   code lives in `@tiny/backend`;
 * - a root `+layout.svelte` and `src/hooks.server.ts`, where the app has none of its own.
 */
export function registerVirtualFiles(root: string, options: TinyOptions) {
  if (!options.backend) {
    setVirtualFiles({});
    return undefined;
  }

  const pkg = backendPackageDir(root);
  const mount: Mount = {
    pkg,
    source: path.join(pkg, 'src', 'routes'),
    target: path.join(routesDir(root, options), ...BACKEND_ROUTE.split('/').filter(Boolean)),
  };

  setVirtualFiles({
    ...backendRouteFiles(mount),
    ...rootLayoutFile(root, options),
    ...serverHooksFile(root),
  });
  return mount;
}

/**
 * The backend's `#lib/…` import from one of its routes, as a file in its `dist`, if there is one.
 *
 * The backend's routes import its lib as `#lib/…`, which the package maps to `src/lib`, while the
 * app imports `@tiny/backend/…` from `dist`. Two copies of a module mean two of each context
 * (e.g. floaters set by `tiny.svelte`), so embedded routes use `dist` too.
 */
export function resolveBackendLib(mount: Mount, id: string, importer: string | undefined) {
  if (!id.startsWith(LIB_PREFIX) || !importer?.split('?', 1)[0].startsWith(mount.source + path.sep)) {
    return undefined;
  }
  const file = path.join(mount.pkg, 'dist', id.slice(LIB_PREFIX.length));
  return fs.existsSync(file) ? file : undefined;
}

/** Each of the backend's route files, mirrored under the mount's target as a module that wraps it. */
function backendRouteFiles({ source, target }: Mount) {
  const files: Record<string, string> = {};
  for (const file of walk(source)) {
    if (!ROUTE_FILE.test(path.basename(file))) {
      continue;
    }
    const real = JSON.stringify(file);
    // `children` is forwarded explicitly (not only via the spread): SvelteKit warns
    // `layout_children_missing` unless a layout's source visibly renders/passes it.
    files[path.join(target, path.relative(source, file))] = file.endsWith('.svelte')
      ? `<script>\n  import Component from ${real};\n  let { children, ...props } = $props();\n</script>\n\n<Component {...props} {children} />\n`
      : `export * from ${real};\n`;
  }
  return files;
}

/** No root layout of the app's own: one that renders its children in the wrapper. */
function rootLayoutFile(root: string, options: TinyOptions): Record<string, string> {
  const layout = rootLayout(root, options);
  if (realExists(layout)) {
    return {};
  }
  return {
    [layout]: [
      '<script>',
      `  import Wrapper from ${JSON.stringify(LAYOUT_WRAPPER)};`,
      '  let { children } = $props();',
      '</script>',
      '',
      '<Wrapper>',
      '  {@render children()}',
      '</Wrapper>',
      '',
    ].join('\n'),
  };
}

/** No server hooks of the app's own: ones that set up the backend's server side. */
function serverHooksFile(root: string): Record<string, string> {
  const entry = path.resolve(root, SERVER_HOOKS);
  // SvelteKit accepts `hooks.server.ts` or a `hooks.server/index.ts` directory (any extension)
  const candidates = HOOKS_EXTENSIONS.flatMap((ext) => [entry + ext, path.join(entry, 'index' + ext)]);
  if (candidates.some(realExists)) {
    return {};
  }
  return {
    [entry + '.ts']: [
      `import { createTiny } from ${JSON.stringify(SERVER_MODULE)};`,
      '',
      'const tiny = await createTiny();',
      '',
      'export const handle = tiny.handle;',
      'export const handleError = tiny.handleError;',
      '',
    ].join('\n'),
  };
}

function* walk(dir: string): Generator<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(file);
    } else {
      yield file;
    }
  }
}
