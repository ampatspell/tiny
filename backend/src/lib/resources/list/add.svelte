<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import { useFloaters } from '#lib/floating/floaters/model.svelte.js';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerSquareRoundedPlus from '#lib/icons/tabler--square-rounded-plus.svelte';
  import { goto } from '$app/navigation';
  import type { ListResource } from '../define';
  import { itemRouteFor } from '../routes';
  import { createEditor } from './create/editor';
  import { create } from './create/floater.svelte';

  let { resource }: { resource: ListResource } = $props();

  let floaters = useFloaters();
  // Its own, so that the page's editor isn't busy while it adds
  let busy = useBusy().nest();
  let editor = $derived(createEditor(resource, busy));
  let add = $derived(editor.withBusy.add);
  let button = $state<Button>();

  // The editor's `add` adds it at once; else it's edited in the floater first
  let addItem = async () => {
    if (add) {
      return await add.action();
    }
    let reference = button?.element;
    if (reference) {
      return await create({ floaters, reference, resource });
    }
  };

  let onClick = async () => {
    let id = await addItem();
    if (id) {
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(itemRouteFor(resource, id));
    }
  };
</script>

{#if !add?.isHidden}
  <Tooltip label="Add new" placement="right">
    <Button bind:this={button} variant="light" isDisabled={add?.isDisabled} {onClick}>
      <Icon icon={TablerSquareRoundedPlus} />
    </Button>
  </Tooltip>
{/if}
