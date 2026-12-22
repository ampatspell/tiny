import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Goose from './markdown/goose.svelte';
import Note from './markdown/note.svelte';
import Variant from './markdown/variant.svelte';

// The components markdown can use, by name: `<Goose />` in markdown renders `goose.svelte`. And the variants it renders
// in, each highlighting code in a theme of its own: the app's pages and the admin (`backend`) in `default`'s, one of
// the playground's own, with the colors of ember-cli-zuglet's website
export default defineMarkdown({
  components: {
    Goose: component({ component: Goose }),
    Note: component({
      component: Note,
      schema: v.object({ kind: v.optional(v.picklist(['info', 'warning'])) }),
    }),
    Variant: component({ component: Variant }),
  },
  variants: {
    default: { highlight: { theme: () => import('./markdown/themes/zuglet.json') } },
    github: { highlight: { theme: 'github-light' } },
    dark: { highlight: { theme: 'github-dark' } },
    nord: { highlight: { theme: 'nord' } },
    plain: { highlight: false },
  },
});
