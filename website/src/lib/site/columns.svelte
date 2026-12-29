<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Heading } from '#lib/server/tree.js';
  import Contents from './contents.svelte';

  // A page beside its table of contents
  let { headings, children }: { headings: Heading[]; children: Snippet } = $props();
</script>

<div class="columns">
  <div class="content">
    {@render children()}
  </div>
  <div class="aside">
    <Contents {headings} />
  </div>
</div>

<style lang="scss">
  .columns {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    // Tiny's is 1, for its single lines
    line-height: 1.3;
    > .content {
      flex: 1;
      min-width: 0;
      max-width: 1024px;
      padding: 25px 20px 80px;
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
    .columns > .aside {
      display: none;
    }
  }
</style>
