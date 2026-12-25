<script lang="ts">
  import type { Snippet } from 'svelte';

  // The landing page's markdown styles, over the site's `.markdown`. Its headings are each the first in a `<Section>`,
  // which has the space above them
  let { children }: { children: Snippet } = $props();
</script>

<div class="theme">
  {@render children()}
</div>

<style lang="scss">
  .theme :global {
    :is(h1, h2) {
      margin-top: 0;
    }

    h1 {
      font-size: 21px;
    }

    h2 {
      font-size: 18px;
    }
  }
</style>
