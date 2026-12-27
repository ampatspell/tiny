<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    title,
    height = 'regular',
    children,
  }: {
    /** Shown above it. */
    title?: string;
    /** `fill` takes up the height that the page has left, `regular` only what it needs. @default 'regular' */
    height?: 'regular' | 'fill';
    /** What's in it. */
    children?: Snippet;
  } = $props();
</script>

<div class={['section', `height-${height}`]}>
  {#if title}
    <div class="header">
      <div class="title">{title}</div>
    </div>
  {/if}
  <div class="content">
    {@render children?.()}
  </div>
</div>

<style lang="scss">
  .section {
    display: flex;
    flex-direction: column;
    border-bottom: 1px solid var(--tiny-border-color-1);
    > .header {
      cursor: default;
      padding: 10px 10px 5px 10px;
      > .title {
        font-weight: 700;
      }
    }
    > .content {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    &:last-child {
      border: none;
    }
    &.height-fill {
      flex: 1;
    }
  }
</style>
