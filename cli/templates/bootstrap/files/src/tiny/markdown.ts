import { component, defineMarkdown, markdown } from '@ampatspell/tiny/markdown/define';
import Goose from './markdown/goose.svelte';

// The variants of markdown, by name, for `@ampatspell/tiny/markdown/markdown.svelte`: `default`, and any others, for
// `<Markdown variant="…" />`. Each has the components it can use: `<Goose />` in markdown renders `goose.svelte`. A
// `schema` (valibot) would check a tag's attributes and give its props; without one, they are its props as they are.
// Fenced code is highlighted in tiny's themes: `highlight: { theme: 'github-light' }` beside `components` would pick one of
// Shiki's, and `highlight: false` leave it plain
export default defineMarkdown(() => ({
  default: markdown({
    components: {
      Goose: component({ component: Goose }),
    },
  }),
}));
