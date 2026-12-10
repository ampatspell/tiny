import fs from 'node:fs';
import path from 'node:path';
import type { Mount } from './index.js';

const ROUTE_FILE = /^\+(page|layout|error|server)(@[^.]*)?(\.server)?\.(svelte|ts|js)$/;

/** Each of the backend's route files, mirrored under the mount's target as a module that wraps it. */
export function backendRouteFiles({ source, target }: Mount) {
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
