import type { Plugin, ResolvedConfig } from 'vite';
import { BACKEND_PACKAGE } from './constants.js';

type SvelteConfigPlugin = Plugin & {
  api?: { options?: { compilerOptions?: { experimental?: { async?: boolean } } } };
};

/** The backend is compiled with the host's Svelte options and uses `await` in markup. */
export function assertSvelteAsync(config: ResolvedConfig) {
  const svelte = config.plugins.find((p) => p.name === 'vite-plugin-svelte:config') as SvelteConfigPlugin | undefined;
  const options = svelte?.api?.options;
  if (options && !options.compilerOptions?.experimental?.async) {
    throw new Error(
      `[tiny] ${BACKEND_PACKAGE} uses \`await\` in components: enable it in your SvelteKit config, ` +
        '`sveltekit({ compilerOptions: { experimental: { async: true } } })`',
    );
  }
}
