<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import Page from '#lib/page/page.svelte';
  import { useNavigationConfirmation } from '#lib/utils/navigation.js';
  import { getter } from '#lib/utils/options.svelte.js';
  import type { RemoteQuery } from '$app/server';
  import { useResources } from '../context.svelte';
  import type { Resource, ResourceData } from '../define';
  import Delete from './button/delete.svelte';
  import Discard from './button/discard.svelte';
  import Public from './button/public.svelte';
  import Save from './button/save.svelte';

  let {
    resource,
    query,
  }: {
    resource: Resource;
    query: RemoteQuery<ResourceData>;
  } = $props();

  let busy = useBusy();
  let resources = useResources();
  let data = $derived(await query);

  let editor = $derived.by(() => {
    return new resource.edit.editor({
      resource,
      data: getter(() => data),
      busy,
    });
  });

  resources.editor(() => editor);

  let Editor = $derived(editor.component);
  let extras = $derived(editor.accessories ?? []);
  let isBusy = $derived(editor.isSaving);
  let title = $derived(editor.title);

  useNavigationConfirmation({
    isDirty: getter(() => editor.isDirty),
    isDestroyed: getter(() => editor.isDestroyed),
  });
</script>

<Page label={title} {isBusy}>
  {#snippet navigation()}
    <Public {editor} />
  {/snippet}
  {#snippet accessories()}
    {#each extras as Accessory, index (index)}
      <Accessory {editor} />
    {/each}
    <Save {editor} />
    <Discard {editor} />
    <Delete {editor} />
  {/snippet}
  <Editor {editor} />
</Page>
