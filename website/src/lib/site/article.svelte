<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { MarkdownTree } from '@ampatspell/tiny/markdown/parse';
  import Tree from '@ampatspell/tiny/markdown/tree.svelte';
  import type { Heading } from '#lib/server/tree.js';
  import Contents from './contents.svelte';

  // A page of a section, from markdown, beside its table of contents. `children` go under it
  let { tree, headings, children }: { tree: MarkdownTree; headings: Heading[]; children?: Snippet } = $props();
</script>

<div class="page">
  <article class="article">
    <Tree {tree} />
    {#if children}
      <div class="footer">{@render children()}</div>
    {/if}
  </article>
  <div class="aside">
    <Contents {headings} />
  </div>
</div>

<style lang="scss">
  .page {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    > .article {
      flex: 1;
      min-width: 0;
      max-width: 1024px;
      padding: 25px 20px 80px;
      > .footer {
        margin-top: 40px;
        padding-top: 15px;
        border-top: 1px solid var(--tiny-border-color-1);
        font-size: var(--tiny-font-size-small);
      }
    }
    > .aside {
      position: sticky;
      top: var(--site-header-height);
      width: 240px;
      max-height: calc(100dvh - var(--site-header-height));
      flex-shrink: 0;
      overflow-y: auto;
    }
  }

  // CSS's, as in the section's layout
  @media (max-width: 1100px) {
    .page > .aside {
      display: none;
    }
  }
</style>
