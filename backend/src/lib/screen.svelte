<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<div class="screen">
  {@render children()}
</div>

<style lang="scss">
  .screen {
    flex: 1;
    width: 100%;
    max-width: 1024px;
    max-height: 576px;
    border: 1px solid var(--tiny-faded-border-color);
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: var(--tiny-shadow);
  }
</style>
