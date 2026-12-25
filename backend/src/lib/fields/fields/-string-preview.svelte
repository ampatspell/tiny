<script lang="ts">
  import Markdown from '#lib/markdown/markdown.svelte';
  import type { StringField } from './string.svelte.ts';

  let { field }: { field: StringField } = $props();

  let source = $derived(field.value);
  // A line of text previews as one line; a textarea as tall as its rows
  let rows = $derived(field.type === 'textarea' ? field.rows : 1);
</script>

<div class="preview" style:--rows={rows}>
  <Markdown {source} variant={field.variant} />
</div>

<style lang="scss">
  .preview {
    border: 1px solid var(--tiny-border-color-1);
    border-radius: 3px;
    padding: 3px 6px;
    min-height: calc(var(--rows) * 1lh + 12px);
    font-size: var(--tiny-font-size-medium);
    user-select: text;
    cursor: auto;
    overflow-wrap: anywhere;
  }
</style>
