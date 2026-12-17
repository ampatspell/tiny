<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import type { Component } from 'svelte';

  let {
    label,
    icon,
    isDisabled,
    onClick: _onClick,
  }: {
    label: string;
    icon: Component;
    isDisabled?: boolean;
    onClick: (reference: HTMLElement) => void;
  } = $props();

  let button = $state<Button>();

  let onClick = () => {
    let reference = button?.element;
    if (reference) {
      _onClick(reference);
    }
  };
</script>

<Tooltip {label} placement="bottom-end">
  <Button bind:this={button} {label} variant="light" {onClick} {isDisabled}>
    <Icon {icon} />
  </Button>
</Tooltip>
