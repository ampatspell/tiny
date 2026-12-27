<script lang="ts">
  import { setBusy } from '#lib/busy.svelte.js';
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import { useConfirm } from '#lib/confirm.js';
  import { messageFor, reportUnexpected } from '#lib/fields/models/errors.js';
  import { useFloaters } from '#lib/floating/floaters/model.svelte.js';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerSquareRoundedPlus from '#lib/icons/tabler--square-rounded-plus.svelte';
  import { goto } from '$app/navigation';
  import { notifyDidSave } from '#lib/events/events.svelte.js';
  import type { AnyResourceList } from '../define';
  import { itemRouteFor } from '../routes';
  import { create } from './create/floater.svelte';

  let { list }: { list: AnyResourceList } = $props();
  let resource = $derived(list.resource);

  let floaters = useFloaters();
  let confirm = useConfirm();
  // Its own, so that the page's editor isn't busy while it adds
  let busy = setBusy();
  let add = $derived(list.add);
  let button = $state<Button>();

  // The new item's id, if it added one
  let addAtOnce = (action: () => Promise<string | undefined>) => {
    return busy.with(async () => {
      const added = await action();
      if (added) {
        notifyDidSave();
      }
      return added;
    });
  };

  // Says why, beside the button: there's no form to show it in
  let onFailed = async (error: unknown) => {
    reportUnexpected('Adding an item to a list failed', error);
    await confirm({
      reference: button?.element,
      title: "Couldn't add it",
      description: messageFor(error),
      confirm: 'Done',
      cancel: false,
    });
  };

  // The list's `add` adds it at once; else it's edited in the floater first
  let addItem = async () => {
    if (add) {
      try {
        return await addAtOnce(add.action);
      } catch (error) {
        await onFailed(error);
        return;
      }
    }
    let reference = button?.element;
    if (reference) {
      return await create({ floaters, reference, list });
    }
  };

  let onClick = async () => {
    let id = await addItem();
    if (id) {
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(itemRouteFor(resource, id));
    }
  };

  let label = 'Add new';
</script>

{#if !add?.isHidden}
  <Tooltip {label} placement="right">
    <Button bind:this={button} variant="light" isDisabled={add?.isDisabled} {onClick} {label}>
      <Icon icon={TablerSquareRoundedPlus} />
    </Button>
  </Tooltip>
{/if}
