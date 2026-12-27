<script lang="ts">
  import type { ResourceEditor } from '#lib/resources/editor.svelte.js';
  import { useConfirm } from '#lib/confirm.js';
  import Button from '#lib/header/button.svelte';
  import TablerTrashX from '#lib/icons/tabler--trash-x.svelte';
  import { goto } from '$app/navigation';

  let { editor }: { editor: ResourceEditor } = $props();

  let confirm = useConfirm();
  let route = $derived(editor.backend);

  let onClick = async (reference: HTMLElement) => {
    let ok = await confirm({
      reference,
      title: 'Delete?',
      description: 'Sure you want to delete it?',
      confirm: 'Delete',
    });
    if (ok) {
      let isDestroyed = await editor.withBusy.destroy?.();
      // If it failed, its page shows why
      if (isDestroyed) {
        // eslint-disable-next-line svelte/no-navigation-without-resolve
        goto(route, { replace: true });
      }
    }
  };
</script>

{#if editor.withBusy.destroy}
  <Button label="Delete" icon={TablerTrashX} {onClick} />
{/if}
