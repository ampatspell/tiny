import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { tiny } from '@ampatspell/tiny/vite';
import { sentrySourceMaps } from '@ampatspell/tiny-sentry/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Read as the app builds, from `.env` or the environment: without them, no source maps are uploaded
  const { SENTRY_URL, SENTRY_AUTH_TOKEN, SENTRY_PROJECT } = loadEnv(mode, process.cwd(), 'SENTRY_');
  console.log('build', SENTRY_URL, SENTRY_AUTH_TOKEN, SENTRY_PROJECT);
  return {
    plugins: [
      tiny({ logging: true }),
      sveltekit({
        adapter: adapter(),
        preprocess: vitePreprocess(),
        experimental: { remoteFunctions: true },
        compilerOptions: { experimental: { async: true } },
      }),
      sentrySourceMaps({ url: SENTRY_URL, authToken: SENTRY_AUTH_TOKEN, project: SENTRY_PROJECT }),
    ],
  };
});
