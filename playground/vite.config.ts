import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { tiny } from '@ampatspell/tiny/vite';
import { sentry } from '@ampatspell/tiny-sentry/vite';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  return {
    plugins: [
      tiny(),
      sveltekit({
        adapter: adapter(),
        preprocess: vitePreprocess(),
        experimental: { remoteFunctions: true },
        compilerOptions: { experimental: { async: true } },
      }),
      sentry(mode),
    ],
  };
});
