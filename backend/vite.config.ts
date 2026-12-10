import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { tiny } from '@tiny/vite';
import { defineConfig } from 'vite';

// Standalone backend: the plugin still provides `virtual:tiny/client`
// (with no extensions here); the backend is served from the root route, so it is not mounted.
// Host apps embedding the backend need the same `remoteFunctions` and `async` flags.
export default defineConfig({
  plugins: [
    tiny({ backend: false }),
    sveltekit({
      adapter: adapter(),
      experimental: { remoteFunctions: true },
      compilerOptions: { experimental: { async: true } },
    }),
  ],
});
