<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    height = 'regular',
    children,
  }: {
    // `fill` takes up the height that the content has left
    height?: 'regular' | 'fill';
    children?: Snippet;
  } = $props();
</script>

<div class={['row', `height-${height}`]}>
  {@render children?.()}
</div>

<style lang="scss">
  .row {
    display: flex;
    flex-direction: row;
    gap: 5px;
    &.height-fill {
      flex: 1 0 auto;
    }
  }
</style>
