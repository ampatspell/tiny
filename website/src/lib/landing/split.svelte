<script lang="ts">
  import type { Snippet } from 'svelte';

  // Two blocks side by side, one below the other on a phone: the second as wide as it is, or both the same with `even`
  let { even = false, children }: { even?: boolean; children?: Snippet } = $props();
</script>

<div class={['split', { even }]}>
  {@render children?.()}
</div>

<style lang="scss">
  .split {
    // The blocks' own margins, which don't collapse in a grid: `gap` is between them instead
    --markdown-spacing: 0px;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 20px;
    margin: 1em 0;
    &.even {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  // CSS's, as in the docs' layout
  @media (max-width: 720px) {
    .split,
    .split.even {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
