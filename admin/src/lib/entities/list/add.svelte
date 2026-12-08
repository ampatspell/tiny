<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerSquareRoundedPlus from '#lib/icons/tabler--square-rounded-plus.svelte';

  let {
    onAdd,
  }: {
    /** Called with the button element, e.g. to anchor a floater to it. */
    onAdd?: (reference: HTMLElement) => void | Promise<void>;
  } = $props();

  let button = $state<Button>();

  let onClick = async () => {
    let reference = button?.element;
    if (reference) {
      await onAdd?.(reference);
    }
  };
</script>

<Tooltip label="Add new" placement="right">
  <Button bind:this={button} variant="light" {onClick}>
    <Icon icon={TablerSquareRoundedPlus} />
  </Button>
</Tooltip>
