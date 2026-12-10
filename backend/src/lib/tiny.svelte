<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setFloaters } from './floating/floaters/model.svelte';
  import Floaters from './floating/floaters/floaters.svelte';

  let { children }: { children?: Snippet } = $props();

  setFloaters();
</script>

<div class="tiny">
  {@render children?.()}
</div>

<Floaters />

<style lang="scss">
  .tiny {
    display: contents;
    font-family: var(--tiny-font-family);
    font-size: var(--tiny-font-size);
    font-weight: var(--tiny-font-weight);
  }
</style>
