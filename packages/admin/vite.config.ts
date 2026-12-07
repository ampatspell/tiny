import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { kitbase } from '@kitbase/vite';
import { defineConfig } from 'vite';

// Standalone admin: the plugin still provides `virtual:kitbase/client`
// (with no extensions here); the admin is served from the root route.
// Host apps embedding the admin need the same `remoteFunctions` and `async` flags.
export default defineConfig({
  plugins: [
    kitbase(),
    sveltekit({
      adapter: adapter(),
      experimental: { remoteFunctions: true },
      compilerOptions: { experimental: { async: true } },
    }),
  ],
});
