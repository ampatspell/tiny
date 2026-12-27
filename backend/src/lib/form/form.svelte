<script module lang="ts">
  /** How wide a form is: up to 320, 450 or 710 pixels, or, with `fill`, all there is, its height too. */
  export type Size = 'small' | 'regular' | 'wide' | 'fill';
</script>

<script lang="ts">
  import { compact } from '#lib/media-queries.js';
  import type { Snippet } from 'svelte';

  let {
    size = 'small',
    onSubmit,
    children,
  }: {
    /** @default 'small' */
    size?: Size;
    /** Called when it's submitted. Without it, it isn't a `<form>`: an editor's page is saved from its header. */
    onSubmit?: () => void;
    /** Its content, in a `Content`. */
    children?: Snippet;
  } = $props();

  let onsubmit = (e: SubmitEvent) => {
    e.preventDefault();
    onSubmit?.();
  };

  let classes = $derived(['form', `size-${size}`]);
</script>

{#if onSubmit}
  <form class={[classes, { compact: compact.current }]} {onsubmit}>
    {@render children?.()}
  </form>
{:else}
  <div class={[classes, { compact: compact.current }]}>
    {@render children?.()}
  </div>
{/if}

<style lang="scss">
  .form {
    &.size-small {
      --min: 280px;
      --max: 320px;
      --width: fit-content;
      &.compact {
        --max: 100%;
        --width: 100%;
      }
    }
    &.size-regular {
      --min: 280px;
      --max: 450px;
      --width: auto;
    }
    &.size-wide {
      --min: 280px;
      --max: 710px;
      --width: auto;
    }
    &.size-fill {
      --max: 100%;
      --width: 100%;
      flex: 1 0 auto;
    }
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px;
    min-width: var(--min);
    max-width: var(--max);
    width: var(--width);
  }
</style>
