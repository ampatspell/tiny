import path from 'node:path';
import type { ViteDevServer } from 'vite';
import type { Mount } from './admin-mount.js';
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
  // virtual one, before SvelteKit handles the event and rescans.
  const hooks = path.resolve(root, SERVER_HOOKS);
  const onFile = (file: string) => {
    if (file === rootLayout(root, options) || file.startsWith(hooks)) {
      remount();
    }
  };
  server.watcher.on('add', onFile);
  server.watcher.on('unlink', onFile);

  // Admin route files added/removed: update the virtual mirror, then replay the
  // event for its virtual path so SvelteKit rescans its routes.
  server.watcher.add(mount.source);
  const onAdminFile = (event: 'add' | 'unlink') => {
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
  server.watcher.on('add', onAdminFile('add'));
  server.watcher.on('unlink', onAdminFile('unlink'));
}
