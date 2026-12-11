import fs from 'node:fs';
import path from 'node:path';
import { BACKEND_ROUTES } from '../constants.js';
import type { Mount } from './index.js';

const ROUTE_FILE = /^\+(page|layout|error|server)(@[^.]*)?(\.server)?\.(svelte|ts|js)$/;

/** Whether `file` is one of the backend's mirrored route files (under `_admin` or `_public`). */
export const isMirroredRouteFile = (source: string, file: string) => {
  const [dir] = path.relative(source, file).split(path.sep);
  return (BACKEND_ROUTES as readonly string[]).includes(dir) && ROUTE_FILE.test(path.basename(file));
};

/**
 * Each of the backend's route files under `_admin` and `_public`, mirrored at the same path under the mount's target
 * as a module that wraps it. Its root layout, error page and page are the standalone app's, and not mirrored.
 */
export const backendRouteFiles = ({ source, target }: Mount) => {
  const files: Record<string, string> = {};
  const all = BACKEND_ROUTES.flatMap((dir) => {
    const absolute = path.join(source, dir);
    return fs.existsSync(absolute) ? [...walk(absolute)] : [];
  });
  for (const file of all) {
    if (!isMirroredRouteFile(source, file)) {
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
};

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
