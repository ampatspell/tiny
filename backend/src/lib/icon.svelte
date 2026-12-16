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
    label,
    isDisabled = false,
    onClick,
    route,
    element = $bindable(),
  }: {
    icon: Component | undefined;
    size?: IconSize;
    // Its name for screen readers, where no text beside it says the same
    label?: string;
    isDisabled?: boolean;
    onClick?: (e: MouseEvent) => void;
    route?: ResolvedPathname;
    element?: HTMLElement;
  } = $props();

  let size = $derived(iconSizes[_size ?? 'regular']);
</script>

{#if Icon}
  {#if route}
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a class="link" href={route} aria-label={label}>
      <div class="icon" style:--size="{size}px" bind:this={element}><Icon /></div>
    </a>
  {:else if onClick}
    <button
      type="button"
      class="icon"
      style:--size="{size}px"
      disabled={isDisabled}
      aria-label={label}
      onclick={onClick}
      bind:this={element}
    >
      <Icon />
    </button>
  {:else}
    <div class="icon" style:--size="{size}px" role={label ? 'img' : undefined} aria-label={label} bind:this={element}>
      <Icon />
    </div>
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
