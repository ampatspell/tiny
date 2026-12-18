<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import Rejection from '#lib/form/rejection.svelte';
  import Page from '#lib/page/page.svelte';
  import { useNavigationConfirmation } from '#lib/utils/navigation.js';
  import { getter } from '#lib/utils/options.svelte.js';
  import type { RemoteQuery } from '$app/server';
  import { untrack } from 'svelte';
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

  // A new one only for another resource: what the app's fields read as they're made is untracked, as a new editor loses
  // the unsaved edits
  let editor = $derived.by(() => {
    const { edit } = resource;
    return untrack(() => {
      return new edit.model({
        resource,
        data: getter(() => data),
        busy,
      });
    });
  });

  resources.editor(() => editor);

  let Editor = $derived(editor.component);
  let extras = $derived(editor.accessories ?? []);
  let isBusy = $derived(editor.isSaving);
  let title = $derived(editor.title);
  let rejection = $derived(editor.fields.rejection);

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
  {#if rejection}
    <div class="rejection">
      <Rejection label={rejection} />
    </div>
  {/if}
  <Editor {editor} />
</Page>

<style lang="scss">
  .rejection {
    /* The sides of a form's padding, and its top: the form below has its own */
    padding: 10px 10px 0 10px;
  }
</style>
