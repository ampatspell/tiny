import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Goose from './markdown/goose.svelte';
import Message from './markdown/message.svelte';
import Note from './markdown/note.svelte';

// The components markdown can use, by name: `<Goose />` in markdown renders `goose.svelte`. And its variants:
// `message` for the message on the home page, with a theme of its own, and the rest for the
// `/markdown` page, each with a theme for code
export default defineMarkdown({
  components: {
    Goose: component({ component: Goose }),
    Note: component({
      component: Note,
      schema: v.object({ kind: v.optional(v.picklist(['info', 'warning'])) }),
    }),
  },
  variants: {
    message: {
      components: { Goose: component({ component: Goose }) },
      theme: Message,
    },
    github: { highlight: { theme: 'github-light' } },
    dark: { highlight: { theme: 'github-dark' } },
    nord: { highlight: { theme: 'nord' } },
    plain: { components: {}, highlight: false },
  },
});
