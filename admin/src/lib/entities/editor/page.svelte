<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import Page from '#lib/page/page.svelte';
  import { useNavigationConfirmation } from '#lib/utils/navigation.js';
  import { getter } from '#lib/utils/options.svelte.js';
  import type { RemoteQuery } from '$app/server';
  import type { Entity, EntityData } from '../define';
  import Delete from './button/delete.svelte';
  import Discard from './button/discard.svelte';
  import Public from './button/public.svelte';
  import Save from './button/save.svelte';

  let { entity, label, query }: { entity: Entity; label: string; query: RemoteQuery<EntityData> } = $props();

  let busy = useBusy();
  let data = $derived(await query);
  let editor = $derived(
    new entity.edit.component({ entity, isNew: false, data: getter(() => data), query: getter(() => query), busy }),
  );
  let Editor = $derived(editor.component);
  let isBusy = $derived(editor.isSaving);

  useNavigationConfirmation({
    isDirty: getter(() => editor.isDirty),
    isDestroyed: getter(() => editor.isDestroyed),
  });
</script>

<Page label={editor.title || label} {isBusy}>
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
