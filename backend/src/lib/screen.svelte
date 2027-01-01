<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<div class="screen">
  {@render children()}
</div>

<style lang="scss">
  .screen {
    width: 100%;
    border: 1px solid var(--tiny-border-color);
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
</style>
