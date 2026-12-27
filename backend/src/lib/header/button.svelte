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
    /** What it does, in its tooltip and for screen readers. */
    label: string;
    /** Its icon, such as one of tiny's `icons`. */
    icon: Component;
    /** Whether it can't be pressed. It can't be while the page is busy, either. @default false */
    isDisabled?: boolean;
    /** Called when it's pressed, with its element, for what opens beside it, such as a confirmation. */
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
