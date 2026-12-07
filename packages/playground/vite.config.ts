import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { kitbase } from '@kitbase/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    kitbase({
      dir: 'src/kitbase',
      admin: { route: '/_admin' },
    }),
    sveltekit({
      adapter: adapter(),
      experimental: { remoteFunctions: true },
      // required by @kitbase/admin (it uses `await` in markup)
      compilerOptions: { experimental: { async: true } },
    }),
  ],
});
