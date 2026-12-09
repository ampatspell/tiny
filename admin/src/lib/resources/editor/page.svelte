<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import Page from '#lib/page/page.svelte';
  import { useNavigationConfirmation } from '#lib/utils/navigation.js';
  import { getter } from '#lib/utils/options.svelte.js';
  import type { RemoteQuery } from '$app/server';
  import type { Resource, ResourceData } from '../define';
  import Delete from './button/delete.svelte';
  import Discard from './button/discard.svelte';
  import Public from './button/public.svelte';
  import Save from './button/save.svelte';

  let {
    resource,
    label,
    query,
  }: {
    resource: Resource;
    label: string;
    query: RemoteQuery<ResourceData>;
  } = $props();

  let busy = useBusy();
  let data = $derived(await query);
  let editor = $derived.by(() => {
    return new resource.edit.component({
      resource,
      isNew: false,
      data: getter(() => data),
      query: getter(() => query),
      busy,
    });
  });
  let Editor = $derived(editor.editor);
  let isBusy = $derived(editor.isSaving);
  let title = $derived(editor.title || label);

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
    <Save {editor} />
    <Discard {editor} />
    <Delete {editor} />
  {/snippet}
  <Editor {editor} />
</Page>
