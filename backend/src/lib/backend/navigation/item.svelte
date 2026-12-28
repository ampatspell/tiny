<script module lang="ts">
  /** `bar` shows its icon, with its name in a tooltip, `menu` both. */
  export type ItemVariant = 'bar' | 'menu';

  type ItemProps = {
    variant?: ItemVariant;
    isCurrent?: boolean;
    /** Whether a line is below it. */
    isSeparated?: boolean;
    name?: string;
    icon: Component;
  } & (
    | {
        route: ResolvedPathname;
      }
    | {
        onClick: (e: MouseEvent) => void;
      }
  );
</script>

<script lang="ts">
  import Tooltip from '#lib/floating/tooltip.svelte';
  import Icon from '#lib/icon.svelte';
  import type { ResolvedPathname } from '$app/types';
  import type { Component } from 'svelte';

  let props: ItemProps = $props();
  let isCurrent = $derived(props.isCurrent ?? false);
  let isSeparated = $derived(props.isSeparated ?? false);
  let variant = $derived(props.variant ?? 'bar');
  let classes = $derived(['item', `variant-${variant}`, { current: isCurrent, separated: isSeparated }]);
  let name = $derived(props.name);
  let label = $derived(variant === 'bar' ? name : undefined);
  let icon = $derived(props.icon);
  let route = $derived('route' in props ? props.route : undefined);
  let onclick = $derived('onClick' in props ? props.onClick : undefined);

  let element = $state<HTMLElement>();

  export { element };
</script>

{#snippet content()}
  {#if variant === 'bar'}
    <Tooltip label={name} offset={16} placement="right">
      <Icon {icon} />
    </Tooltip>
  {:else}
    <Icon {icon} />
    <div class="name">{name}</div>
  {/if}
{/snippet}

{#if route}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
  <a bind:this={element} class={classes} href={route} aria-label={label} aria-current={isCurrent ? 'page' : undefined}>
    {@render content()}
  </a>
{:else}
  <button type="button" bind:this={element} class={classes} aria-label={label} {onclick}>{@render content()}</button>
{/if}

<style lang="scss">
  .item {
    --tiny-focus-border-color: var(--tiny-navigation-focus-border-color);
    position: relative;
    display: flex;
    flex-direction: row;
    padding: 10px;
    gap: 5px;
    align-items: center;
    font-size: var(--tiny-font-size-small);
    text-decoration: none;
    &:hover {
      background: var(--tiny-navigation-hover-background-color);
    }
    &.current {
      background: var(--tiny-navigation-active-background-color);
    }
    &.variant-menu {
      padding: 14px 20px;
      gap: 12px;
      font-size: var(--tiny-font-size);
      > .name {
        min-width: 0;
        white-space: nowrap;
        text-overflow: ellipsis;
        overflow: hidden;
      }
    }
    /* The line is in the padding: the item is as tall as the others, and as the page's header, whose line it meets */
    &.separated {
      padding-bottom: 9px;
      border-bottom: 1px solid var(--tiny-navigation-border-color);
      &.variant-menu {
        padding-bottom: 13px;
      }
    }
    /* Its own ring, apart from the item's edges: an outline is only as round as the item, whose background is square */
    &:focus-visible {
      outline: none;
      &::after {
        content: '';
        position: absolute;
        inset: 4px;
        border: 1px solid var(--tiny-focus-border-color);
        border-radius: 3px;
        pointer-events: none;
      }
    }
  }
</style>
