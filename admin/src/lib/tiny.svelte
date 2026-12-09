<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setTiny } from './context.svelte';
  import type { Any } from './utils/utils';

  let { children }: { children?: Snippet } = $props();

  setTiny({} as Any);
</script>

<div class="tiny">
  {@render children?.()}
</div>

<style lang="scss">
  .tiny {
    display: contents;
    font-family: var(--tiny-font-family);
    font-size: var(--tiny-font-size);
    font-weight: var(--tiny-font-weight);
  }
</style>
