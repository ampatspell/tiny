<script lang="ts">
  import Tooltip from '#lib/floating/tooltip.svelte';
  import Icon from '#lib/icon.svelte';
  import type { Component } from 'svelte';

  // An icon in a field's header, its `label` shown in a tooltip, such as the field's description; with `onClick`, a
  // button, such as a markdown field's Preview, faded and not clickable while `isDisabled`
  let {
    label,
    icon,
    isDisabled = false,
    onClick,
  }: {
    label: string;
    icon: Component;
    isDisabled?: boolean;
    onClick?: (e: MouseEvent) => void;
  } = $props();
</script>

<Tooltip {label}>
  <div class={['accessory', { disabled: isDisabled }]}>
    <Icon {icon} size="tiny" {label} {isDisabled} {onClick} />
  </div>
</Tooltip>

<style lang="scss">
  .accessory {
    display: flex;
    transition: 0.15s ease-in-out opacity;
    &.disabled {
      opacity: 0.25;
      pointer-events: none;
    }
  }
</style>
