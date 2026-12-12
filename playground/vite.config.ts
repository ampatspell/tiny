import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { tiny } from '@ampatspell/tiny/vite';
import { defineConfig } from 'vite';

const emails = `${import.meta.dirname}/src/emails/`;

export default defineConfig({
  plugins: [
    tiny({ logging: true }),
    sveltekit({
      adapter: adapter(),
      experimental: { remoteFunctions: true },
      compilerOptions: { experimental: { async: true } },
      // Styles are compiled as the component is, not by Vite's CSS pipeline: an email's are injected (below), and
      // injected styles skip that pipeline, Sass included
      preprocess: vitePreprocess(),
      // An email's styles go into the rendered `head`, for `renderEmail` to inline, not into a CSS file
      dynamicCompileOptions: ({ filename }) => {
        if (filename.startsWith(emails)) {
          return { css: 'injected' };
        }
      },
    }),
  ],
});
