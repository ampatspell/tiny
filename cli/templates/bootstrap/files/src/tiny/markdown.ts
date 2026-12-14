import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import Goose from './markdown/goose.svelte';

// The components markdown can use, by name, for `@ampatspell/tiny/markdown/markdown.svelte`: `<Goose />` in markdown
// renders `goose.svelte`. A `schema` (valibot) would check a tag's attributes and give its props; without one, they are
// its props as they are
export default defineMarkdown(() => ({
  Goose: component({ component: Goose }),
}));
