import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { tiny } from '@tiny/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    // Logs every query and file operation to the console
    tiny({ logging: true }),
    sveltekit({
      adapter: adapter(),
      experimental: { remoteFunctions: true },
      compilerOptions: { experimental: { async: true } },
    }),
  ],
});
