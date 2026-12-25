<script lang="ts">
  import type { Snippet } from 'svelte';

  // A grid of `<Feature>`s
  let { children }: { children?: Snippet } = $props();
</script>

<div class="features">
  {@render children?.()}
</div>

<style lang="scss">
  .features {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 15px;
    margin: 1em 0;
  }
</style>
