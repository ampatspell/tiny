<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import { useFloaters } from '#lib/floating/floaters/model.svelte.js';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerSquareRoundedPlus from '#lib/icons/tabler--square-rounded-plus.svelte';
  import { goto } from '$app/navigation';
  import type { ListResource } from '../define';
  import { itemRouteFor } from '../routes';
  import { create } from './create/floater.svelte';

  let { resource }: { resource: ListResource } = $props();

  let floaters = useFloaters();
  let button = $state<Button>();

  let onClick = async () => {
    let reference = button?.element;
    if (!reference) {
      return;
    }
    let id = await create({ floaters, reference, resource });
    if (id) {
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(itemRouteFor(resource, id));
    }
  };
</script>

<Tooltip label="Add new" placement="right">
  <Button bind:this={button} variant="light" {onClick}>
    <Icon icon={TablerSquareRoundedPlus} />
  </Button>
</Tooltip>
