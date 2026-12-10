import path from 'node:path';
import type { Plugin } from 'vite';
import { backendPackageDir, registerVirtualFiles, resolveBackendLib } from './backend-mount.js';
import { BACKEND_PACKAGE, LAYOUT_WRAPPER, SERVER_PACKAGE } from './constants.js';
import { resolveOptions, rootLayout, type TinyOptions } from './options.js';
import { assertSvelteAsync } from './svelte-options.js';
import { loadVirtualModule, resolveVirtualModule } from './virtual-modules.js';
import { getVirtualFile, isVirtualFile, resolveVirtualFile } from './virtual-routes.js';
import { watchFiles } from './watch.js';
import { wrapLayout } from './wrap-layout.js';

export type { TinyOptions } from './options.js';

export function tiny(userOptions: TinyOptions = {}): Plugin {
  const options = resolveOptions(userOptions);
  let root = process.cwd();

  // Register virtual routes right away: SvelteKit may scan routes before any
  // plugin hook of ours runs (e.g. `svelte-kit sync`).
  let mount = registerVirtualFiles(root, options);
  const remount = () => {
    mount = registerVirtualFiles(root, options);
    return mount;
  };

  return {
    name: 'tiny',
    // Run before SvelteKit and vite-plugin-svelte so our resolve/load hooks win.
    enforce: 'pre',

    config(config) {
      const configured = path.resolve(config.root ?? process.cwd());
      if (configured !== root) {
        root = configured;
        remount();
      }
      return {
        // The backend ships uncompiled source that imports our virtual modules, so the
        // host app's Vite must process it (no pre-bundling, no externalizing in SSR).
        optimizeDeps: { exclude: [BACKEND_PACKAGE] },
        ssr: { noExternal: [BACKEND_PACKAGE], external: [SERVER_PACKAGE] },
        // SvelteKit sets an explicit `server.fs.allow`; the browser must be able to load
        // the backend's files from wherever the package really lives (e.g. a linked workspace).
        ...(mount && { server: { fs: { allow: [backendPackageDir(root)] } } }),
      };
    },

    resolveId(id, importer) {
      return (
        resolveVirtualModule(id, importer, mount) ??
        (mount && resolveBackendLib(mount, id, importer)) ??
        resolveVirtualFile(id, importer, root)
      );
    },

    load(id) {
      // Only the bare file; `?svelte&type=style` etc. are handled by vite-plugin-svelte.
      return loadVirtualModule(id, options) ?? getVirtualFile(id);
    },

    transform(code, id) {
      // The virtual layout (no root layout of the app's own) is already wrapped.
      if (!options.backend || id.includes('?') || id !== rootLayout(root, options) || isVirtualFile(id)) {
        return;
      }
      return wrapLayout(code, id, LAYOUT_WRAPPER);
    },

    configResolved(config) {
      if (mount) {
        assertSvelteAsync(config);
      }
    },

    configureServer(server) {
      if (mount) {
        watchFiles(server, root, options, mount, remount);
      }
    },
  };
}
