import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Note from './markdown/note.svelte';

// The components markdown can use, by name, for `@ampatspell/tiny/markdown/markdown.svelte`: `<Note>` in
// markdown renders `note.svelte`, with the props its `schema` gives from the tag's attributes
export default defineMarkdown(() => ({
  Note: component({
    component: Note,
    schema: v.object({ kind: v.optional(v.picklist(['info', 'warning'])) }),
  }),
}));
