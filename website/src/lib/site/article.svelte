<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { MarkdownTree } from '@ampatspell/tiny/markdown/parse';
  import Tree from '@ampatspell/tiny/markdown/tree.svelte';
  import type { Heading } from '#lib/server/tree.js';
  import Columns from './columns.svelte';

  // A page of a section, from markdown, beside its table of contents. `children` go under it
  let { tree, headings, children }: { tree: MarkdownTree; headings: Heading[]; children?: Snippet } = $props();
</script>

<Columns {headings}>
  <article>
    <Tree {tree} />
    {#if children}
      <div class="footer">{@render children()}</div>
    {/if}
  </article>
</Columns>

<style lang="scss">
  .footer {
    margin-top: 40px;
    padding-top: 15px;
    border-top: 1px solid var(--tiny-border-color);
    font-size: var(--tiny-font-size-small);
  }
</style>
