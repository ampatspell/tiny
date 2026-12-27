<script module lang="ts">
  type CardWidth = 'fit' | 'flex';
  type CardVariant = 'regular' | 'smaller';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    children,
    width = 'flex',
    variant = 'regular',
  }: { children?: Snippet; width?: CardWidth; variant?: CardVariant } = $props();
</script>

<div class={['card', `width-${width}`, `variant-${variant}`]}>
  {@render children?.()}
</div>

<style lang="scss">
  .card {
    &.width-fit {
      --width: fit-content;
    }
    &.width-flex {
      --width: 100%;
    }

    &.variant-regular {
      --border-radius: 6px;
    }
    &.variant-smaller {
      --border-radius: 6px;
    }

    flex: 1;
    display: flex;
    flex-direction: column;
    width: 100%;
    width: var(--width);
    overflow: hidden;
    background: var(--tiny-card-background-color);
    border-radius: var(--border-radius);
    box-shadow: var(--tiny-shadow);
  }
</style>
