import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defaultDark, defaultLight, tiny } from '@ampatspell/tiny/vite';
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
            colors: defaultLight,
          },
          dark: {
            highlight: 'ayu-mirage',
            colors: defaultDark,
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
