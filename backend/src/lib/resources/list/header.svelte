<script lang="ts">
  import Public from '#lib/button/specific/public.svelte';
  import Header from '#lib/header/header.svelte';
  import Title from '#lib/header/title.svelte';
  import { useAction } from '#lib/utils/action.svelte.js';
  import { resolveBackend } from '#lib/paths.js';
  import type { ListResource } from '../define';
  import Add from './add.svelte';

  let { resource }: { resource: ListResource } = $props();
  let label = $derived(resource.label);
  let route = useAction({ action: resolveBackend('/_admin/(nav)') });
  let canAdd = $derived(!!resource.edit.defaults);
</script>

<Header>
  <Title {label} />
  {#snippet accessories()}
    <Public {route} />
    {#if canAdd}
      <Add {resource} />
    {/if}
  {/snippet}
</Header>
