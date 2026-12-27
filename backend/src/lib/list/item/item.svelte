<script lang="ts">
  import type { ResolvedPathname } from '$app/types';
  import type { Snippet } from 'svelte';

  let {
    route,
    isCurrent,
    children,
  }: {
    route: ResolvedPathname | undefined;
    isCurrent?: boolean;
    children?: Snippet;
  } = $props();
</script>

<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
<a class={['item', { current: isCurrent }]} href={route} aria-current={isCurrent ? 'page' : undefined}>
  {@render children?.()}
</a>

<style lang="scss">
  .item {
    min-height: 36px;
    display: flex;
    flex-direction: row;
    gap: 10px;
    align-items: center;
    padding: 4px 10px;
    text-decoration: none;
    border-bottom: 1px solid var(--tiny-faded-border-color);
    transition: 0.15s ease-in-out background-color;
    &:hover,
    &.current {
      background: var(--tiny-selected-background-color);
    }
  }
</style>
