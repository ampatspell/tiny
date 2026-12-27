<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import Page from '#lib/page/page.svelte';
  import { useNavigationConfirmation } from '#lib/utils/navigation.js';
  import { getter } from '#lib/utils/options.js';
  import type { RemoteQuery } from '$app/server';
  import { untrack } from 'svelte';
  import { useResources } from '../context.svelte';
  import type { Resource, ResourceData } from '../define';
  import Delete from './button/delete.svelte';
  import Discard from './button/discard.svelte';
  import Public from './button/public.svelte';
  import Save from './button/save.svelte';
  import Rejection from './rejection.svelte';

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

  let id = $derived(data.id);

  // A new one only for another item, without the last one's edits: what the app's fields read as they're made is
  // untracked, as a new editor loses the unsaved edits
  let editor = $derived.by(() => {
    const { edit } = resource;
    void id;
    return untrack(() => {
      return new edit.model({
        resource,
        data: getter(() => data),
        isNew: false,
        busy,
      });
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
    <Rejection {editor} />
    {#each extras as Accessory, index (index)}
      <Accessory {editor} />
    {/each}
    <Save {editor} />
    <Discard {editor} />
    <Delete {editor} />
  {/snippet}
  <Editor {editor} />
</Page>
