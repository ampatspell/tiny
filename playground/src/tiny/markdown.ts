import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Goose from './markdown/goose.svelte';
import Note from './markdown/note.svelte';

// The components markdown can use, by name: `<Goose />` in markdown renders `goose.svelte`
export default defineMarkdown(() => ({
  Goose: component({ component: Goose }),
  Note: component({
    component: Note,
    schema: v.object({ kind: v.optional(v.picklist(['info', 'warning'])) }),
  }),
}));
