<script lang="ts">
  import Public from '#lib/button/specific/public.svelte';
  import { useFloaters } from '#lib/floating/floaters/model.svelte.js';
  import Header from '#lib/header/header.svelte';
  import Title from '#lib/header/title.svelte';
  import { useAction } from '#lib/utils/action.svelte.js';
  import { resolveAdmin } from '#lib/paths.js';
  import { goto } from '$app/navigation';
  import type { ListResource } from '../define';
  import { itemRouteFor } from '../routes';
  import Add from './add.svelte';
  import { create } from './create/floater.svelte';

  let { resource }: { resource: ListResource } = $props();
  let label = $derived(resource.label);
  let route = useAction({ action: resolveAdmin('/(nav)') });
  let canAdd = $derived(!!resource.edit.defaults);

  let floaters = useFloaters();

  let onAdd = async (reference: HTMLElement) => {
    let id = await create({ floaters, reference, resource });
    if (id) {
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(itemRouteFor(resource, id));
    }
  };
</script>

<Header>
  <Title {label} />
  {#snippet accessories()}
    <Public {route} />
    {#if canAdd}
      <Add {onAdd} />
    {/if}
  {/snippet}
</Header>
