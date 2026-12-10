import path from 'node:path';
import type { ViteDevServer } from 'vite';
import type { Mount } from './backend-mount.js';
import { SERVER_HOOKS } from './constants.js';
import { rootLayout, type TinyOptions } from './options.js';

/**
 * Keeps the virtual files in step with the disk while the dev server runs. `remount` registers
 * them again and returns the new mount.
 */
export function watchFiles(
  server: ViteDevServer,
  root: string,
  options: TinyOptions,
  mount: Mount,
  remount: () => Mount | undefined,
) {
  // A root layout or server hooks file created or deleted: drop or provide the
  // virtual one, before SvelteKit handles the event and rescans. Vite has the
  // module at that path cached as it was (virtual or real), so drop that too.
  const hooks = path.resolve(root, SERVER_HOOKS);
  const onFile = (file: string) => {
    const layout = rootLayout(root, options);
    if (file === layout) {
      remount();
      invalidate(server, [layout]);
    } else if (file.startsWith(hooks)) {
      remount();
      invalidate(server, [file, hooks + '.ts']);
    }
  };
  server.watcher.on('add', onFile);
  server.watcher.on('unlink', onFile);

  // Backend route files added/removed: update the virtual mirror, then replay the
  // event for its virtual path so SvelteKit rescans its routes.
  server.watcher.add(mount.source);
  const onBackendFile = (event: 'add' | 'unlink') => {
    return (file: string) => {
      if (!file.startsWith(mount.source + path.sep)) {
        return;
      }
      const next = remount();
      if (next && path.basename(file).startsWith('+')) {
        server.watcher.emit(event, path.join(next.target, path.relative(next.source, file)));
      }
    };
  };
  server.watcher.on('add', onBackendFile('add'));
  server.watcher.on('unlink', onBackendFile('unlink'));

  // The backend's `dist` rewritten (`svelte-package --watch` empties and rebuilds it on start):
  // Vite's HMR leaves importers with different `?t=` for the same module, i.e. two copies of it
  // and of its contexts (e.g. floaters). Once the writes settle, start over with one copy each.
  const dist = path.join(mount.pkg, 'dist');
  server.watcher.add(dist);
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const onDistFile = (file: string) => {
    if (!file.startsWith(dist + path.sep)) {
      return;
    }
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      reload(server);
    }, DIST_SETTLE_MS);
  };
  server.watcher.on('add', onDistFile);
  server.watcher.on('change', onDistFile);
  server.watcher.on('unlink', onDistFile);
}

/** How long the backend's `dist` must go unwritten before the app is reloaded. */
const DIST_SETTLE_MS = 300;

/** Drops every environment's module graph and reloads it, so each module is loaded once again. */
function reload(server: ViteDevServer) {
  for (const environment of Object.values(server.environments)) {
    environment.moduleGraph.invalidateAll();
    environment.hot.send({ type: 'full-reload' });
  }
}

/** Drops the files' modules from every environment's module graph, so they are loaded again. */
function invalidate(server: ViteDevServer, files: string[]) {
  for (const environment of Object.values(server.environments)) {
    for (const file of files) {
      for (const mod of environment.moduleGraph.getModulesByFile(file) ?? []) {
        environment.moduleGraph.invalidateModule(mod);
      }
    }
  }
}
