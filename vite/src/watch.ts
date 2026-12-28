import path from 'node:path';
import type { DevEnvironment, HotUpdateOptions, ViteDevServer } from 'vite';
import type { Mount } from './mounts/index.js';
import { type ResolvedOptions } from './options.js';
import { isMirroredRouteFile } from './mounts/backend-routes.js';
import { rootError } from './mounts/root-error.js';
import { rootLayout } from './mounts/root-layout.js';
import { hooksEntry } from './mounts/hooks.js';
import { ownThemeModules, themeCssModule } from './modules/theme.js';

/**
 * Keeps the virtual files in step with the disk while the dev server runs. `remount` registers
 * them again and returns the new mount.
 */
export const watchFiles = (
  server: ViteDevServer,
  root: string,
  options: ResolvedOptions,
  mount: Mount,
  remount: () => Mount | undefined,
) => {
  // A root layout, error page or hooks file created or deleted: drop or provide the
  // virtual one, before SvelteKit handles the event and rescans. Vite has the
  // module at that path cached as it was (virtual or real), so drop that too.
  const hooks = [hooksEntry(root, 'server'), hooksEntry(root, 'client')];
  const onFile = (file: string) => {
    const pages = [rootLayout(root, options), rootError(root, options)];
    const entry = hooks.find((hook) => file.startsWith(hook));
    if (pages.includes(file)) {
      remount();
      invalidate(server, [file]);
    } else if (entry) {
      remount();
      invalidate(server, [file, entry + '.ts']);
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
      if (next && isMirroredRouteFile(next.source, file)) {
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
};

/**
 * The modules to update when `files`, the app's own themes, change: the admin's colors, right away. Its
 * highlighted code has them once the page is reloaded, as the highlighter keeps the themes it has loaded. `undefined`
 * for any other file.
 */
export const hotTheme = ({ file }: HotUpdateOptions, environment: DevEnvironment, files: string[]) => {
  if (!files.includes(file)) {
    return undefined;
  }
  for (const { resolvedId } of ownThemeModules) {
    const theme = environment.moduleGraph.getModuleById(resolvedId);
    if (theme) {
      environment.moduleGraph.invalidateModule(theme);
    }
  }
  const module = environment.moduleGraph.getModuleById(themeCssModule.resolvedId);
  return module ? [module] : [];
};

/** How long the backend's `dist` must go unwritten before the app is reloaded. */
const DIST_SETTLE_MS = 300;

/** Drops every environment's module graph and reloads it, so each module is loaded once again. */
const reload = (server: ViteDevServer) => {
  for (const environment of Object.values(server.environments)) {
    environment.moduleGraph.invalidateAll();
    environment.hot.send({ type: 'full-reload' });
  }
};

/** Drops the files' modules from every environment's module graph, so they are loaded again. */
const invalidate = (server: ViteDevServer, files: string[]) => {
  for (const environment of Object.values(server.environments)) {
    for (const file of files) {
      for (const mod of environment.moduleGraph.getModulesByFile(file) ?? []) {
        environment.moduleGraph.invalidateModule(mod);
      }
    }
  }
};
