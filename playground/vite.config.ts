import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { tiny } from '@ampatspell/tiny/vite';
import { loadSentryEnv, sentrySourceMaps } from '@ampatspell/tiny-sentry/vite';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  return {
    plugins: [
      tiny({
        logging: true,
        theme: {
          light: {
            highlight: 'ayu-light',
            colors: {
              'background-color': '#fcfcfc',
              'color': '#5c6166',
              'accent-color': '#f29718',
              'on-accent-color': '#000',
              'critical-color': '#e65050',
              'card-background-color': '#fafafa',
              'selected-background-color': '#6b7d8f24',
              'checked-background-color': 'var(--tiny-accent-color)',
              'checked-color': 'var(--tiny-on-accent-color)',
              'navigation-background-color': '#f8f9fa',
              'navigation-color': '#5c6166',
              'navigation-hover-background-color': '#ecedee',
              'navigation-active-background-color': '#dfe1e2',
              'navigation-border-color': '#e5e6e8',
            },
          },
          dark: {
            highlight: 'ayu-mirage',
            colors: {
              'background-color': '#242936',
              'color': '#cccac2',
              'accent-color': '#ffcc66',
              'on-accent-color': '#000',
              'critical-color': '#ff6666',
              'focus-border-color': '#ffcc66',
              'card-background-color': '#282e3b',
              'selected-background-color': '#63759926',
              'checked-background-color': 'var(--tiny-accent-color)',
              'checked-color': 'var(--tiny-on-accent-color)',
              'button-background-color': 'var(--tiny-color)',
              'button-color': 'var(--tiny-background-color)',
              'tooltip-background-color': 'var(--tiny-card-background-color)',
              'tooltip-color': 'var(--tiny-color)',
              'navigation-background-color': '#1f2430',
              'navigation-color': '#cccac2',
              'navigation-hover-background-color': '#2c313e',
              'navigation-active-background-color': '#393e4b',
              'navigation-border-color': '#333945',
            },
          },
        },
      }),
      sveltekit({
        adapter: adapter(),
        preprocess: vitePreprocess(),
        experimental: { remoteFunctions: true },
        compilerOptions: { experimental: { async: true } },
      }),
      // Without `SENTRY_URL`, `SENTRY_AUTH_TOKEN` and `SENTRY_PROJECT`, no source maps are uploaded
      sentrySourceMaps(loadSentryEnv(mode)),
    ],
  };
});
