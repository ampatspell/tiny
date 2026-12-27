<script lang="ts">
  import { linesFor } from '#lib/input.svelte';
  import Markdown from '#lib/markdown/markdown.svelte';
  import type { StringField } from './string.svelte.ts';

  let { field }: { field: StringField } = $props();

  let source = $derived(field.value);
  let isTextarea = $derived(field.type === 'textarea');
  let isFill = $derived(field.rows === 'fill');
  // A line of text previews as one line at least, and all of it shows; a textarea as tall as the textarea, and scrolls
  let lines = $derived(isTextarea ? linesFor(field.rows) : 1);
</script>

<div class={['preview', { textarea: isTextarea, fill: isFill }]} style:--lines={lines}>
  <Markdown {source} variant={field.variant} />
</div>

<style lang="scss">
  .preview {
    border: 1px solid var(--tiny-border-color);
    background: var(--tiny-input-background-color);
    border-radius: 3px;
    padding: 3px 6px;
    --height: calc(var(--lines) * 1lh + 12px);
    min-height: var(--height);
    font-size: var(--tiny-font-size-medium);
    user-select: text;
    cursor: auto;
    overflow-wrap: anywhere;
    &.textarea {
      height: var(--height);
      min-height: 0;
      overflow-y: auto;
      resize: vertical;
    }
    &.fill {
      flex: 1 0 auto;
      resize: none;
    }
  }
</style>
