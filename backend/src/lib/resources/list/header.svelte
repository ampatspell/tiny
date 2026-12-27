<script lang="ts">
  import MenuButton from '#lib/backend/navigation/menu/button.svelte';
  import Public from '#lib/button/specific/public.svelte';
  import Header from '#lib/header/header.svelte';
  import Title from '#lib/header/title.svelte';
  import { fromOptional } from '#lib/utils/action.svelte.js';
  import type { AnyResourceList } from '../define';
  import Add from './add.svelte';

  let { list }: { list: AnyResourceList } = $props();
  let resource = $derived(list.resource);
  let label = $derived(resource.label);
  let route = $derived(fromOptional(list.frontend, 'hides', 'hides'));
  let canAdd = $derived(!!list.add || !!list.defaults);
</script>

<Header>
  <MenuButton />
  <Title {label} />
  {#snippet accessories()}
    <Public {route} />
    {#if canAdd}
      <Add {list} />
    {/if}
  {/snippet}
</Header>
