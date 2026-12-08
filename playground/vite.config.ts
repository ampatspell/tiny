import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { tiny } from '@tiny/vite';
import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite';

// Resolve workspace packages (@tiny/admin) to their src instead of dist; see admin/scripts/exports.ts
const conditions = ['source'];

export default defineConfig({
  resolve: { conditions: [...conditions, ...defaultClientConditions] },
  ssr: { resolve: { conditions: [...conditions, ...defaultServerConditions] } },
  plugins: [
    tiny(),
    sveltekit({
      adapter: adapter(),
      experimental: { remoteFunctions: true },
      compilerOptions: { experimental: { async: true } },
    }),
  ],
});
