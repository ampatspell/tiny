import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Duck from './markdown/duck.svelte';
import Note from './markdown/note.svelte';

// The components markdown can use, by name: `<Duck name="Zeeba" />` in markdown renders `duck.svelte`
export default defineMarkdown(() => ({
  Duck: component({
    component: Duck,
    schema: v.object({ name: v.optional(v.string()), loud: v.optional(v.literal(true)) }),
  }),
  Note: component({
    component: Note,
    schema: v.object({ kind: v.optional(v.picklist(['info', 'warning'])) }),
  }),
}));
