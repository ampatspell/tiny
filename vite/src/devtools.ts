import { svelteDevtools } from '@sveltejs/vite-devtools-svelte';
import { DevToolsIntegration } from '@vitejs/devtools/integration';
import type { Plugin } from 'vite';

/**
 * Svelte DevTools (`@sveltejs/vite-devtools-svelte`) in the Vite DevTools dock, in dev only. The Svelte Inspector is in
 * it: hold alt-x and click an element to open its component in the editor.
 *
 * The dock's icon starts hidden: shift-alt-d shows it, and it stays shown in that browser from then on (the dock's
 * "Hide" command hides it again). The inspector works with it hidden too, once the browser has entered the one-time
 * code the dev server prints, which it asks for in the dock: so in a new browser, shift-alt-d first.
 *
 * The dock is what Vite's `devtools` option turns on, and a plugin can't set that option (Vite ignores it from a
 * `config()` hook), so its plugins are added here, as Vite would add them for `devtools: { … }`. An app that sets
 * `devtools` itself gets none of these: it sets up the dock, and `svelteDevtools()`, as it likes.
 */
export const devtools = async (): Promise<Plugin[]> => {
  const options = { embeddedVisibility: 'passive' } as const;
  const integration = (await DevToolsIntegration({ command: 'serve', devtools: { options } })) as Plugin[];
  const plugins = [...integration, ...svelteDevtools()];
  for (const plugin of plugins) {
    onlyWhenServing(plugin);
  }
  return plugins;
};

/** Keeps the plugin to `vite dev` (on top of its own `apply`), and out of an app that sets `devtools` itself. */
const onlyWhenServing = (plugin: Plugin) => {
  const apply = plugin.apply;
  plugin.apply = (config, env) => {
    if (env.command !== 'serve' || config.devtools !== undefined) {
      return false;
    }
    if (typeof apply === 'function') {
      return apply(config, env);
    }
    return apply === undefined || apply === 'serve';
  };
};
