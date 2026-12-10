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
