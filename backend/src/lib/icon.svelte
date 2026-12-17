<script lang="ts" module>
  export type IconSize = 'tiny' | 'small' | 'regular' | 'medium' | 'large';
  export const iconSizes: { [key in IconSize]: number } = {
    tiny: 11,
    small: 14,
    regular: 16,
    medium: 18,
    large: 32,
  };
</script>

<script lang="ts">
  import type { ResolvedPathname } from '$app/types';

  import type { Component } from 'svelte';

  let {
    icon: Icon,
    size: _size,
    onClick,
    route,
    element = $bindable(),
  }: {
    icon: Component | undefined;
    size?: IconSize;
    onClick?: (e: MouseEvent) => void;
    route?: ResolvedPathname;
    element?: HTMLElement;
  } = $props();

  let size = $derived(iconSizes[_size ?? 'regular']);

  let onclick = (e: MouseEvent) => {
    onClick?.(e);
  };
</script>

{#snippet content()}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div class="icon" style:--size="{size}px" {onclick} bind:this={element}>
    <Icon />
  </div>
{/snippet}

{#if Icon}
  {#if route}
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a class="link" href={route}>
      {@render content()}
    </a>
  {:else}
    {@render content()}
  {/if}
{/if}

<style lang="scss">
  .icon {
    width: var(--size);
    height: var(--size);
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
  }
  .link {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
  }
</style>
