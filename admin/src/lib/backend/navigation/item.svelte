<script module lang="ts">
  export type ItemProps = {
    isCurrent?: boolean;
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
  let classes = $derived(['item', props.isCurrent && 'current']);
  let name = $derived(props.name);
  let icon = $derived(props.icon);
  let route = $derived('route' in props ? props.route : undefined);
  let onclick = $derived('onClick' in props ? props.onClick : undefined);

  let element = $state<HTMLElement>();

  export { element };
</script>

{#snippet content()}
  <Tooltip label={name} offset={16} placement="right">
    <Icon {icon} />
  </Tooltip>
{/snippet}

{#if route}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
  <a bind:this={element} class={classes} href={route}>{@render content()}</a>
{:else}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div bind:this={element} class={classes} {onclick}>{@render content()}</div>
{/if}

<style lang="scss">
  .item {
    display: flex;
    flex-direction: row;
    padding: 10px;
    gap: 5px;
    align-items: center;
    font-size: var(--tiny-font-size-small);
    text-decoration: none;
    &:hover {
      background: #222;
    }
    &.current {
      background: #111;
    }
  }
</style>
