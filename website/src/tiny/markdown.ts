import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import { names } from '#lib/docs/docs.js';
import Button from '#lib/landing/button.svelte';
import Feature from '#lib/landing/feature.svelte';
import Features from '#lib/landing/features.svelte';
import Screenshot from '#lib/landing/screenshot.svelte';
import Section from '#lib/landing/section.svelte';
import Split from '#lib/landing/split.svelte';

// The landing page's components, for `src/lib/landing/index.md`
export default defineMarkdown({
  components: {
    Section: component({ component: Section }),
    Split: component({ component: Split, schema: v.object({ even: v.optional(v.literal(true)) }) }),
    Screenshot: component({
      component: Screenshot,
      schema: v.object({ name: v.picklist(['admin', 'form']), alt: v.string() }),
    }),
    Button: component({ component: Button, schema: v.object({ doc: v.picklist(names) }) }),
    Features: component({ component: Features }),
    Feature: component({ component: Feature, schema: v.object({ title: v.string(), doc: v.picklist(names) }) }),
  },
});
