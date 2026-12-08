<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerSquareRoundedPlus from '#lib/icons/tabler--square-rounded-plus.svelte';

  let onAdd = async (reference: HTMLElement) => {};

  let button = $state<Button>();

  let onClick = async () => {
    let reference = button?.element;
    if (reference) {
      onAdd(reference);
    }
  };
</script>

<Tooltip label="Add new" placement="right">
  <Button bind:this={button} variant="light" {onClick}>
    <Icon icon={TablerSquareRoundedPlus} />
  </Button>
</Tooltip>
