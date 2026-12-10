import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { tiny } from '@ampatspell/tiny-vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    tiny({ logging: true }),
    sveltekit({
      adapter: adapter(),
      experimental: { remoteFunctions: true },
      compilerOptions: { experimental: { async: true } },
    }),
  ],
});
