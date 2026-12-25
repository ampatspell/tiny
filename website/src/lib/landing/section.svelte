<script lang="ts">
  import type { Snippet } from 'svelte';

  // A part of the landing page, with space between it and the next
  let { children }: { children?: Snippet } = $props();
</script>

<section class="section">
  {@render children?.()}
</section>

<style lang="scss">
  .section {
    // Collapses with the next section's, and with those of its own first and last blocks
    margin: 70px 0;
    &:first-child {
      margin-top: 0;
    }
    &:last-child {
      margin-bottom: 0;
    }
  }
</style>
