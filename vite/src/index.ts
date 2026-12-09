import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { Plugin } from 'vite';
import { getVirtualFile, isVirtualFile, realExists, setVirtualFiles } from './virtual-routes.js';
import { wrapLayout } from './wrap-layout.js';

export interface TinyOptions {
  /**
   * Embed the admin. Nothing is written into the app; all of it happens through virtual files
   * and transforms:
   * - the admin's own `src/routes` tree is mirrored under `/_admin`;
   * - the app's root `+layout.svelte` is wrapped in the admin's `hello.svelte`, so every page
   *   (the admin's included) renders inside it. With no root layout, one is provided;
   * - with no `src/hooks.server.{ts,js}` of the app's own, one is provided that sets up the
   *   admin's server side. An app with its own hooks calls `createTiny()` from
   *   `@tiny/admin/server` itself.
   *
   * Pass `false` for none of it (e.g. the standalone admin).
   * @default true
   */
  admin?: boolean;
  /**
   * The app's routes directory (SvelteKit's `files.routes`).
   * @default 'src/routes'
   */
  routes?: string;
  /**
   * Log the server's operations to the console as they happen, for development: `true` for the database's queries
   * and the files' operations, or `{ database, files }` for some. Passed to `createTiny()` through
   * `virtual:tiny/server`.
   * @default false
   */
  logging?: boolean | { database?: boolean; files?: boolean };
}

const ADMIN_PACKAGE = '@tiny/admin';
/** The admin's server-side core; loaded from node_modules, never bundled (native better-sqlite3). */
const SERVER_PACKAGE = '@tiny/server';
/** Route the admin is mounted at. */
const ADMIN_ROUTE = '/_admin';
/** Component the app's root layout is wrapped in. */
const LAYOUT_WRAPPER = `${ADMIN_PACKAGE}/hello.svelte`;
/** Module with the admin's server-side setup (`createTiny`). */
const SERVER_MODULE = `${ADMIN_PACKAGE}/server`;
/** Root-relative server hooks entry, without extension (SvelteKit's `files.hooks.server`). */
const SERVER_HOOKS = 'src/hooks.server';
/** Extensions SvelteKit looks for on the hooks entry (`moduleExtensions`). */
const HOOKS_EXTENSIONS = ['.ts', '.js'];
/** Root-relative directory with app-provided extensions (`resources.ts` → the admin's resources). */
const EXTENSIONS_DIR = '/src/tiny';
const CLIENT_ID = 'virtual:tiny/client';
const RESOLVED_CLIENT_ID = '\0' + CLIENT_ID;
/** Server-only virtual module with the app's migrations (`migrations/*.ts`), thumbnails (`thumbnails.ts`) and `logging`. */
const SERVER_ID = 'virtual:tiny/server';
const RESOLVED_SERVER_ID = '\0' + SERVER_ID;
const APP_PATHS = '$app/paths';
const RESOLVED_ADMIN_PATHS = '\0tiny:admin-paths';
/** The admin's subpath import for its own lib (`imports` in its package.json). */
const LIB_PREFIX = '#lib/';
const KIT_APP_PATHS = /[\\/]@sveltejs[\\/]kit[\\/]src[\\/]runtime[\\/]app[\\/]paths(?:[\\/]index\.js)?$/;

export function tiny(userOptions: TinyOptions = {}): Plugin {
  const admin = userOptions.admin ?? true;
  const options = { ...userOptions, admin };
  let root = process.cwd();
  const rootLayout = () => {
    return path.resolve(root, options.routes ?? 'src/routes', '+layout.svelte');
  };
  const adminBase = options.admin ? ADMIN_ROUTE : '';

  // Register virtual routes right away: SvelteKit may scan routes before any
  // plugin hook of ours runs (e.g. `svelte-kit sync`).
  let mount = registerVirtualFiles(root, options);

  /** Maps an import specifier to a virtual route file, if it is one. */
  const toVirtual = (id: string, importer?: string) => {
    const [file] = id.split('?', 1);
    const candidates = file.startsWith('.')
      ? importer
        ? [path.resolve(path.dirname(importer.split('?', 1)[0]), file)]
        : []
      : path.isAbsolute(file)
        ? [file, path.join(root, file)] // absolute, or root-relative ("/src/…")
        : [];
    const match = candidates.find(isVirtualFile);
    return match && match + id.slice(file.length);
  };

  return {
    name: 'tiny',
    // Run before SvelteKit and vite-plugin-svelte so our resolve/load hooks win.
    enforce: 'pre',

    config(config) {
      const configured = path.resolve(config.root ?? process.cwd());
      if (configured !== root) {
        root = configured;
        mount = registerVirtualFiles(root, options);
      }
      return {
        // The admin ships uncompiled source that imports our virtual modules, so the
        // host app's Vite must process it (no pre-bundling, no externalizing in SSR).
        optimizeDeps: { exclude: [ADMIN_PACKAGE] },
        ssr: { noExternal: [ADMIN_PACKAGE], external: [SERVER_PACKAGE] },
        // SvelteKit sets an explicit `server.fs.allow`; the browser must be able to load
        // the admin's files from wherever the package really lives (e.g. a linked workspace).
        ...(mount && { server: { fs: { allow: [adminPackageDir(root)] } } }),
      };
    },

    resolveId(id, importer) {
      if (id === CLIENT_ID) {
        return RESOLVED_CLIENT_ID;
      }
      if (id === SERVER_ID) {
        return RESOLVED_SERVER_ID;
      }
      // Admin code writes `resolve('/about')` against its own route ids; when embedded,
      // give it a `$app/paths` whose `resolve` prefixes the mount point.
      // (SvelteKit aliases `$app/paths` to its runtime before plugins see it, so match both)
      if (
        (id === APP_PATHS || KIT_APP_PATHS.test(id)) &&
        mount &&
        importer?.split('?', 1)[0].startsWith(mount.pkg + path.sep)
      ) {
        return RESOLVED_ADMIN_PATHS;
      }
      // The admin's routes import its lib as `#lib/…`, which the package maps to `src/lib`, while the
      // app imports `@tiny/admin/…` from `dist`. Two copies of a module mean two of each context
      // (e.g. floaters set by `tiny.svelte`), so embedded routes use `dist` too.
      if (mount && id.startsWith(LIB_PREFIX) && importer?.split('?', 1)[0].startsWith(mount.source + path.sep)) {
        const file = path.join(mount.pkg, 'dist', id.slice(LIB_PREFIX.length));
        if (fs.existsSync(file)) {
          return file;
        }
      }
      return toVirtual(id, importer);
    },

    load(id) {
      if (id === RESOLVED_CLIENT_ID) {
        return [
          `export const adminBase = ${JSON.stringify(adminBase)};`,
          `export const embedded = ${JSON.stringify(options.admin)};`,
          // Optional: a glob, so an app without the file still builds. import.meta.glob inside a virtual
          // module must use root-relative ("/…") patterns.
          `const resourceModules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/resources.ts`)}, { eager: true, import: 'default' });`,
          'export const resources = Object.values(resourceModules)[0] ?? [];',
          // Only its `preview`: the thumbnails themselves are made on the server
          `const thumbnailModules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/thumbnails.ts`)}, { eager: true, import: 'default' });`,
          "export const preview = Object.values(thumbnailModules)[0]?.preview ?? 'original';",
          '',
        ].join('\n');
      }
      if (id === RESOLVED_SERVER_ID) {
        return [
          // Bundled, so they are there in production too (the build has no `src/`).
          `const modules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/migrations/*.ts`)}, { eager: true });`,
          "/** The app's migrations, keyed by file name without extension. */",
          'export const migrations = Object.fromEntries(',
          "  Object.entries(modules).map(([file, migration]) => [file.slice(file.lastIndexOf('/') + 1, -'.ts'.length), migration]),",
          ');',
          // Optional, as `resources.ts`
          `const thumbnailModules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/thumbnails.ts`)}, { eager: true, import: 'default' });`,
          "/** The app's thumbnails: from the default export of `thumbnails.ts`, or none. */",
          'export const thumbnails = Object.values(thumbnailModules)[0]?.thumbnails ?? {};',
          '/** What the server logs: `tiny({ logging })`. */',
          `export const logging = ${JSON.stringify(options.logging ?? false)};`,
          '',
        ].join('\n');
      }
      if (id === RESOLVED_ADMIN_PATHS) {
        return [
          `import { resolve as resolveRoute } from ${JSON.stringify(APP_PATHS)};`,
          `export * from ${JSON.stringify(APP_PATHS)};`,
          `const mount = ${JSON.stringify(adminBase)};`,
          '/** `resolve()` for admin route ids/paths (`/about`), mounted under the admin route. */',
          'export function resolve(id, ...rest) {',
          '  return resolveRoute(/^\\/(?=$|[?#])/.test(id) ? mount + id.slice(1) : mount + id, ...rest);',
          '}',
          '',
        ].join('\n');
      }
      // Only the bare file; `?svelte&type=style` etc. are handled by vite-plugin-svelte.
      return getVirtualFile(id);
    },

    transform(code, id) {
      // The virtual layout (no root layout of the app's own) is already wrapped.
      if (!options.admin || id.includes('?') || id !== rootLayout() || isVirtualFile(id)) {
        return;
      }
      return wrapLayout(code, id, LAYOUT_WRAPPER);
    },

    // The admin is compiled with the host's Svelte options and uses `await` in markup.
    configResolved(config) {
      if (!mount) {
        return;
      }
      const svelte = config.plugins.find((p) => p.name === 'vite-plugin-svelte:config') as
        (Plugin & { api?: { options?: { compilerOptions?: { experimental?: { async?: boolean } } } } }) | undefined;
      const options = svelte?.api?.options;
      if (options && !options.compilerOptions?.experimental?.async) {
        throw new Error(
          `[tiny] ${ADMIN_PACKAGE} uses \`await\` in components: enable it in your SvelteKit config, ` +
            '`sveltekit({ compilerOptions: { experimental: { async: true } } })`',
        );
      }
    },

    configureServer(server) {
      if (!mount) {
        return;
      }

      // A root layout or server hooks file created or deleted: drop or provide the
      // virtual one, before SvelteKit handles the event and rescans.
      const hooks = path.resolve(root, SERVER_HOOKS);
      const onFile = (file: string) => {
        if (file === rootLayout() || file.startsWith(hooks)) {
          mount = registerVirtualFiles(root, options);
        }
      };
      server.watcher.on('add', onFile);
      server.watcher.on('unlink', onFile);

      // Admin route files added/removed: update the virtual mirror, then replay the
      // event for its virtual path so SvelteKit rescans its routes.
      server.watcher.add(mount.source);
      const onAddUnlink = (event: 'add' | 'unlink') => (file: string) => {
        if (!mount || !file.startsWith(mount.source + path.sep)) {
          return;
        }
        mount = registerVirtualFiles(root, options);
        if (mount && path.basename(file).startsWith('+')) {
          server.watcher.emit(event, path.join(mount.target, path.relative(mount.source, file)));
        }
      };
      server.watcher.on('add', onAddUnlink('add'));
      server.watcher.on('unlink', onAddUnlink('unlink'));
    },
  };
}

/** The admin package's directory (real path), resolved from the host app. */
function adminPackageDir(root: string) {
  const require = createRequire(path.join(root, 'package.json'));
  return path.dirname(require.resolve(`${ADMIN_PACKAGE}/package.json`));
}

/** The admin package's own `src/routes`. */
function adminRoutesDir(root: string) {
  return path.join(adminPackageDir(root), 'src', 'routes');
}

const ROUTE_FILE = /^\+(page|layout|error|server)(@[^.]*)?(\.server)?\.(svelte|ts|js)$/;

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

/**
 * Registers the app's virtual files:
 * - the admin's route tree, mirrored under `<routes>/_admin/`. Each virtual file only wraps
 *   the real one, so module ids under `src/routes` stay consistent for SvelteKit while the
 *   code lives in `@tiny/admin`;
 * - a root `+layout.svelte` and `src/hooks.server.ts`, where the app has none of its own.
 */
function registerVirtualFiles(root: string, options: TinyOptions) {
  const files: Record<string, string> = {};
  let mount: { pkg: string; source: string; target: string } | undefined;

  if (options.admin) {
    const source = adminRoutesDir(root);
    const target = path.join(
      path.resolve(root, options.routes ?? 'src/routes'),
      ...ADMIN_ROUTE.split('/').filter(Boolean),
    );
    mount = { pkg: adminPackageDir(root), source, target };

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

    // No root layout of the app's own: provide one that renders its children in the wrapper.
    const layout = path.resolve(root, options.routes ?? 'src/routes', '+layout.svelte');
    if (!realExists(layout)) {
      files[layout] = [
        '<script>',
        `  import Wrapper from ${JSON.stringify(LAYOUT_WRAPPER)};`,
        '  let { children } = $props();',
        '</script>',
        '',
        '<Wrapper>',
        '  {@render children()}',
        '</Wrapper>',
        '',
      ].join('\n');
    }

    // No server hooks of the app's own: provide ones that set up the admin's server side.
    const entry = path.resolve(root, SERVER_HOOKS);
    // SvelteKit accepts `hooks.server.ts` or a `hooks.server/index.ts` directory (any extension)
    const candidates = HOOKS_EXTENSIONS.flatMap((ext) => [entry + ext, path.join(entry, 'index' + ext)]);
    if (!candidates.some(realExists)) {
      files[entry + '.ts'] = [
        `import { createTiny } from ${JSON.stringify(SERVER_MODULE)};`,
        '',
        'const tiny = await createTiny();',
        '',
        'export const handle = tiny.handle;',
        'export const handleError = tiny.handleError;',
        '',
      ].join('\n');
    }
  }

  setVirtualFiles(files);
  return mount;
}
