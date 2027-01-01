import type { Plugin, ResolvedConfig } from 'vite';
import { BACKEND_PACKAGE } from './constants.js';

type SvelteConfigPlugin = Plugin & {
  api?: { options?: { compilerOptions?: { experimental?: { async?: boolean } } } };
};

type SvelteKitSetupPlugin = Plugin & {
  api?: { options?: { experimental?: { remoteFunctions?: boolean } } };
};

/**
 * The backend is compiled with the host's Svelte options: it uses `await` in markup, and its
 * routes and lib use remote functions.
 */
export const assertSvelteOptions = (config: ResolvedConfig) => {
  const missing = [...missingAsync(config), ...missingRemoteFunctions(config)];
  if (missing.length) {
    throw new Error(
      `[tiny] ${BACKEND_PACKAGE} uses ${missing.map(({ uses }) => uses).join(' and ')}: enable ` +
        `${missing.length > 1 ? 'them' : 'it'} in your SvelteKit config, ` +
        `\`sveltekit({ ${missing.map(({ option }) => option).join(', ')} })\``,
    );
  }
};

const missingAsync = (config: ResolvedConfig) => {
  const svelte = findPlugin<SvelteConfigPlugin>(config, 'vite-plugin-svelte:config');
  const options = svelte?.api?.options;
  if (!options || options.compilerOptions?.experimental?.async) {
    return [];
  }
  return [{ uses: '`await` in components', option: 'compilerOptions: { experimental: { async: true } }' }];
};

const missingRemoteFunctions = (config: ResolvedConfig) => {
  const kit = findPlugin<SvelteKitSetupPlugin>(config, 'vite-plugin-sveltekit-setup');
  const options = kit?.api?.options;
  if (!options || options.experimental?.remoteFunctions) {
    return [];
  }
  return [{ uses: 'remote functions', option: 'experimental: { remoteFunctions: true }' }];
};

const findPlugin = <T extends Plugin>(config: ResolvedConfig, name: string) => {
  return config.plugins.find((p) => p.name === name) as T | undefined;
};

/** Throws if `tiny({ timezone })` doesn't exist: else the app would, only as it starts. */
export const assertTimeZone = (timeZone: string | undefined) => {
  if (timeZone === undefined) {
    return;
  }
  try {
    // Not by `Temporal`, which also takes a full date and time, such as `2026-01-01T00:00Z`, for its time zone
    new Intl.DateTimeFormat(undefined, { timeZone });
  } catch {
    throw new Error(
      `[tiny] tiny({ timezone }) has to be a time zone, such as "Europe/Riga" or "UTC", not "${timeZone}"`,
    );
  }
};
