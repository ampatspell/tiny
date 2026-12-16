import path from 'node:path';
import type { Plugin, PluginOption } from 'vite';
import { devtools } from './devtools.js';
import { backendPackageDir, registerVirtualFiles, resolveBackendLib, versionQuery } from './mounts/index.js';
import { BACKEND_CLIENT_DEPS, BACKEND_PACKAGE, SERVER_PACKAGE } from './constants.js';
import { resolveOptions, type TinyOptions } from './options.js';
import { LAYOUT_WRAPPER, wrapRootLayout } from './mounts/root-layout.js';
import { assertSvelteOptions } from './asserts.js';
import { injectEmailCss, notifyEmailsChanged } from './emails.js';
import { loadVirtualModule, resolveVirtualModule } from './modules/index.js';
import { createRemoteWarnings } from './remote-warnings.js';
import { isChecked } from './remotes.js';
import { dropRequestLines } from './requests.js';
import { getVirtualFile, resolveVirtualFile } from './routes.js';
import { isServerOnly, SERVER_ONLY_MESSAGE } from './server-only.js';
import { watchFiles } from './watch.js';

export type { TinyOptions } from './options.js';

export const tiny = (userOptions: TinyOptions = {}): PluginOption[] => {
  const options = resolveOptions(userOptions);
  const remotes = createRemoteWarnings();
  // Set by `tiny check`, for the build to fail if it warns
  const isStrict = !!process.env.TINY_CHECK;
  let root = process.cwd();

  // Register virtual routes right away: SvelteKit may scan routes before any
  // plugin hook of ours runs (e.g. `svelte-kit sync`).
  let mount = registerVirtualFiles(root, options);
  const remount = () => {
    mount = registerVirtualFiles(root, options);
    return mount;
  };

  const plugin: Plugin = {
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
        // Its own deps still need pre-bundling, which Vite won't discover inside an excluded package.
        optimizeDeps: {
          exclude: [BACKEND_PACKAGE],
          include: BACKEND_CLIENT_DEPS.map((dep) => `${BACKEND_PACKAGE} > ${dep}`),
        },
        ssr: { noExternal: [BACKEND_PACKAGE], external: [SERVER_PACKAGE] },
        // SvelteKit sets an explicit `server.fs.allow`; the browser must be able to load
        // the backend's files from wherever the package really lives (e.g. a linked workspace).
        ...(mount && { server: { fs: { allow: [backendPackageDir(root)] } } }),
      };
    },

    async resolveId(id, importer) {
      const lib = mount && resolveBackendLib(mount, id, importer);
      if (lib) {
        // As the app's root layout imports the wrapper (`?v=…` when installed in node_modules), so
        // the routes and the wrapper share one copy of each module, and of each context
        const wrapper = await this.resolve(LAYOUT_WRAPPER, undefined, { skipSelf: true });
        return lib + versionQuery(wrapper?.id);
      }
      return resolveVirtualModule(id) ?? resolveVirtualFile(id, importer, root);
    },

    load(id) {
      if (this.environment.config.consumer === 'client' && isServerOnly(id, root)) {
        this.error(SERVER_ONLY_MESSAGE);
      }
      // Only the bare file; `?svelte&type=style` etc. are handled by vite-plugin-svelte.
      return loadVirtualModule(id, options) ?? getVirtualFile(id);
    },

    transform(code, id) {
      // The server's, which has the remote functions themselves
      if (this.environment.config.consumer === 'server' && isChecked(code, id)) {
        if (this.environment.mode === 'build') {
          remotes.collect(code, id);
        } else {
          remotes.check(code, id, (message) => {
            this.environment.logger.warn(`[tiny] ${message}`);
          });
        }
      }
      return injectEmailCss(code, id, root) ?? wrapRootLayout(code, id, root, options);
    },

    buildStart() {
      if (this.environment.mode === 'build' && this.environment.config.consumer === 'server') {
        remotes.start();
      }
    },

    async moduleParsed(info) {
      if (this.environment.config.consumer === 'server') {
        await remotes.addUses(this, info);
      }
    },

    async buildEnd(error) {
      if (!error && this.environment.mode === 'build' && this.environment.config.consumer === 'server') {
        let hasWarned = false;
        await remotes.report(this, {
          root,
          routes: mount?.target,
          warn: (message) => {
            hasWarned = true;
            this.environment.logger.warn(`[tiny] ${message}`);
          },
        });
        if (hasWarned && isStrict) {
          this.error('`tiny check` fails on the [tiny] warnings above');
        }
      }
    },

    hotUpdate(options) {
      // Once per environment: the server's, where the emails are loaded
      if (this.environment.config.consumer === 'server') {
        notifyEmailsChanged(options, root);
      }
    },

    configResolved(config) {
      if (mount) {
        assertSvelteOptions(config);
      }
    },

    configureServer(server) {
      dropRequestLines(server, options);
      if (mount) {
        watchFiles(server, root, options, mount, remount);
      }
    },
  };

  return [plugin, options.devtools && devtools()];
};
