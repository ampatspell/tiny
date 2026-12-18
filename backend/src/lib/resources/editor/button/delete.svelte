<script lang="ts">
  import type { ResourceEditor } from '#lib/resources/editor.svelte.js';
  import { useFloaters } from '#lib/floating/floaters/model.svelte.js';
  import { confirm } from '#lib/floating/layout/confirmation.svelte';
  import TablerTrashX from '#lib/icons/tabler--trash-x.svelte';
  import { goto } from '$app/navigation';
  import Light from './light.svelte';

  let { editor }: { editor: ResourceEditor } = $props();

  let floaters = useFloaters();
  let route = $derived(editor.backend);

  let onClick = async (reference: HTMLElement) => {
    let ok = await confirm({
      floaters,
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
  <Light label="Delete" icon={TablerTrashX} {onClick} />
{/if}
