import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import Goose from './markdown/goose.svelte';

// The components markdown can use, by name, for `@ampatspell/tiny/markdown/markdown.svelte`: `<Goose />` in markdown
// renders `goose.svelte`. A `schema` (valibot) would check a tag's attributes and give its props; without one, they are
// its props as they are. Fenced code is highlighted in tiny's theme: `highlight: { theme: 'github-light' }` beside
// `components` would pick one of Shiki's, and `highlight: false` leave it plain
export default defineMarkdown({
  components: {
    Goose: component({ component: Goose }),
  },
});
