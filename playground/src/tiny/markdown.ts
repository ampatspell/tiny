import { component, defineMarkdown, markdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Goose from './markdown/goose.svelte';
import Message from './markdown/message.svelte';
import Note from './markdown/note.svelte';

// The variants of markdown, by name: `default`'s components, such as `<Goose />`, which renders `goose.svelte`; and
// `message` for the message on the home page, with a theme of its own, for its code too
export default defineMarkdown(() => ({
  default: markdown({
    components: {
      Goose: component({
        component: Goose,
      }),
      Note: component({
        component: Note,
        schema: v.object({
          kind: v.optional(v.picklist(['info', 'warning'])),
        }),
      }),
    },
  }),
  message: markdown({
    components: {
      Goose: component({
        component: Goose,
      }),
    },
    theme: Message,
    highlight: { theme: 'github-dark' },
  }),
}));
