import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Goose from './markdown/goose.svelte';
import Note from './markdown/note.svelte';

// The components markdown can use, by name: `<Goose />` in markdown renders `goose.svelte`. And the themes it highlights
// code with, by name, for the admin's Markdown page: the app's pages and the admin (`default` and `backend`) are tiny's
export default defineMarkdown({
  components: {
    Goose: component({ component: Goose }),
    Note: component({
      component: Note,
      schema: v.object({ kind: v.optional(v.picklist(['info', 'warning'])) }),
    }),
  },
  highlight: {
    themes: {
      github: 'github-light',
      dark: 'github-dark',
      nord: 'nord',
      plain: false,
    },
  },
});
