<script lang="ts">
  import Public from '#lib/button/specific/public.svelte';
  import Header from '#lib/header/header.svelte';
  import Title from '#lib/header/title.svelte';
  import { useAction } from '#lib/utils/action.svelte.ts';
  import { resolve } from '$app/paths';
  import type { ListEntity } from '../define';
  import Add from './add.svelte';

  let { entity }: { entity: ListEntity } = $props();
</script>

<Header>
  <Title label={entity.label} />
  {#snippet accessories()}
    <Public route={useAction({ action: resolve('/(nav)') })} />
    <Add />
  {/snippet}
</Header>
