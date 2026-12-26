import { component, defineMarkdown, markdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Goose from './markdown/goose.svelte';
import Message from './markdown/message.svelte';
import Note from './markdown/note.svelte';

// The variants of markdown, by name: `default`'s components, such as `<Goose />`, which renders `goose.svelte`; `message`
// for the message on the home page, with a theme of its own; and the rest for the `/markdown` page, each with a theme
// for code
export default defineMarkdown(() => ({
  default: markdown({
    components: {
      Goose: component({ component: Goose }),
      Note: component({
        component: Note,
        schema: v.object({ kind: v.optional(v.picklist(['info', 'warning'])) }),
      }),
    },
  }),
  message: markdown({
    components: { Goose: component({ component: Goose }) },
    theme: Message,
    highlight: { theme: 'github-dark' },
  }),
  github: markdown({ highlight: { theme: 'github-light' } }),
  dark: markdown({ highlight: { theme: 'github-dark' } }),
  nord: markdown({ highlight: { theme: 'nord' } }),
  plain: markdown({ components: {}, highlight: false }),
}));
