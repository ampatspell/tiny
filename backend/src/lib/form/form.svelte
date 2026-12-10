<script module lang="ts">
  export type Size = 'small' | 'regular' | 'wide' | 'fill';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    size = 'small',
    onSubmit,
    children,
  }: {
    size?: Size;
    onSubmit?: () => void;
    children?: Snippet;
  } = $props();

  let onsubmit = (e: SubmitEvent) => {
    e.preventDefault();
    onSubmit?.();
  };

  let classes = $derived(['form', `size-${size}`]);
</script>

{#if onSubmit}
  <form class={classes} {onsubmit}>
    {@render children?.()}
  </form>
{:else}
  <div class={classes}>
    {@render children?.()}
  </div>
{/if}

<style lang="scss">
  .form {
    &.size-small {
      --min: 280px;
      --max: 320px;
      --width: fit-content;
      /* The width below which a split view's sidebar opens from a kebab button (sidebar/model.svelte.ts) */
      @media (max-width: 720px) {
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
