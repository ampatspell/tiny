import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { Plugin } from 'vite';
import { getVirtualFile, isVirtualFile, setVirtualFiles } from './virtual-routes.js';

export interface KitbaseOptions {
  /**
   * Directory (relative to the project root) with app-provided extensions:
   * `widgets/*.svelte` are rendered on the admin dashboard.
   * @default 'src/kitbase'
   */
  dir?: string;
  /**
   * Mount the admin UI at this route: the admin's own `src/routes` tree is mirrored
   * under it as virtual files (nothing is written into the app's `src/routes`).
   * Omit to not mount the admin.
   */
  admin?: { route: string };
  /**
   * The app's routes directory (SvelteKit's `files.routes`).
   * @default 'src/routes'
   */
  routes?: string;
}

const ADMIN_PACKAGE = '@kitbase/admin';
const CLIENT_ID = 'virtual:kitbase/client';
const RESOLVED_CLIENT_ID = '\0' + CLIENT_ID;
const APP_PATHS = '$app/paths';
const RESOLVED_ADMIN_PATHS = '\0kitbase:admin-paths';
const KIT_APP_PATHS = /[\\/]@sveltejs[\\/]kit[\\/]src[\\/]runtime[\\/]app[\\/]paths(?:[\\/]index\.js)?$/;

export function kitbase(options: KitbaseOptions = {}): Plugin {
  // import.meta.glob inside a virtual module must use root-relative ("/…") patterns.
  const dir = '/' + (options.dir ?? 'src/kitbase').replace(/^\/+|\/+$/g, '');
  let root = process.cwd();
  const adminBase = options.admin ? normalizeBase(options.admin.route) : '';

  // Register virtual routes right away: SvelteKit may scan routes before any
  // plugin hook of ours runs (e.g. `svelte-kit sync`).
  let mount = registerRoutes(root, options);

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
    name: 'kitbase',
    // Run before SvelteKit and vite-plugin-svelte so our resolve/load hooks win.
    enforce: 'pre',

    config(config) {
      const configured = path.resolve(config.root ?? process.cwd());
      if (configured !== root) {
        root = configured;
        mount = registerRoutes(root, options);
      }
      return {
        // The admin ships uncompiled source that imports our virtual modules, so the
        // host app's Vite must process it (no pre-bundling, no externalizing in SSR).
        optimizeDeps: { exclude: [ADMIN_PACKAGE] },
        ssr: { noExternal: [ADMIN_PACKAGE] },
        // SvelteKit sets an explicit `server.fs.allow`; the browser must be able to load
        // the admin's files from wherever the package really lives (e.g. a linked workspace).
        ...(mount && { server: { fs: { allow: [adminPackageDir(root)] } } }),
      };
    },

    resolveId(id, importer) {
      if (id === CLIENT_ID) return RESOLVED_CLIENT_ID;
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
      return toVirtual(id, importer);
    },

    load(id) {
      if (id === RESOLVED_CLIENT_ID) {
        return [
          `export const adminBase = ${JSON.stringify(adminBase)};`,
          `export const widgets = import.meta.glob(${JSON.stringify(`${dir}/widgets/*.svelte`)});`,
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
          "  return resolveRoute(/^\\/(?=$|[?#])/.test(id) ? mount + id.slice(1) : mount + id, ...rest);",
          '}',
          '',
        ].join('\n');
      }
      // Only the bare file; `?svelte&type=style` etc. are handled by vite-plugin-svelte.
      return getVirtualFile(id);
    },

    // The admin is compiled with the host's Svelte options and uses `await` in markup.
    configResolved(config) {
      if (!mount) return;
      const svelte = config.plugins.find((p) => p.name === 'vite-plugin-svelte:config') as
        | (Plugin & { api?: { options?: { compilerOptions?: { experimental?: { async?: boolean } } } } })
        | undefined;
      const options = svelte?.api?.options;
      if (options && !options.compilerOptions?.experimental?.async) {
        throw new Error(
          `[kitbase] ${ADMIN_PACKAGE} uses \`await\` in components: enable it in your SvelteKit config, ` +
            '`sveltekit({ compilerOptions: { experimental: { async: true } } })`',
        );
      }
    },

    // Admin route files added/removed in dev: update the virtual mirror, then replay
    // the event for its virtual path so SvelteKit rescans its routes.
    configureServer(server) {
      if (!mount) return;
      server.watcher.add(mount.source);
      const onAddUnlink = (event: 'add' | 'unlink') => (file: string) => {
        if (!mount || !file.startsWith(mount.source + path.sep)) return;
        mount = registerRoutes(root, options);
        if (mount && path.basename(file).startsWith('+')) {
          server.watcher.emit(event, path.join(mount.target, path.relative(mount.source, file)));
        }
      };
      server.watcher.on('add', onAddUnlink('add'));
      server.watcher.on('unlink', onAddUnlink('unlink'));
    },
  };
}

function normalizeBase(route: string) {
  const segments = route.split('/').filter(Boolean);
  if (segments.length === 0) {
    throw new Error('[kitbase] admin.route must not be "/"');
  }
  return '/' + segments.join('/');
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
    if (entry.isDirectory()) yield* walk(file);
    else yield file;
  }
}

/**
 * Mirrors the admin's route tree under `<routes>/<admin.route>/` as virtual files.
 * Each virtual file only wraps the real one, so module ids under `src/routes` stay
 * consistent for SvelteKit while the code lives in `@kitbase/admin`.
 */
function registerRoutes(root: string, options: KitbaseOptions) {
  const files: Record<string, string> = {};
  let mount: { pkg: string; source: string; target: string } | undefined;

  if (options.admin) {
    const source = adminRoutesDir(root);
    const target = path.join(
      path.resolve(root, options.routes ?? 'src/routes'),
      ...normalizeBase(options.admin.route).split('/').filter(Boolean),
    );
    mount = { pkg: adminPackageDir(root), source, target };

    for (const file of walk(source)) {
      if (!ROUTE_FILE.test(path.basename(file))) continue;
      const real = JSON.stringify(file);
      // `children` is forwarded explicitly (not only via the spread): SvelteKit warns
      // `layout_children_missing` unless a layout's source visibly renders/passes it.
      files[path.join(target, path.relative(source, file))] = file.endsWith('.svelte')
        ? `<script>\n  import Component from ${real};\n  let { children, ...props } = $props();\n</script>\n\n<Component {...props} {children} />\n`
        : `export * from ${real};\n`;
    }
  }

  setVirtualFiles(files);
  return mount;
}
