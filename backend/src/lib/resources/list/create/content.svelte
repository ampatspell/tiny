<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import Button from '#lib/button/button.svelte';
  import Card from '#lib/card.svelte';
  import Actions from '#lib/form/actions.svelte';
  import Form from '#lib/form/form.svelte';
  import Header from '#lib/form/header.svelte';
  import Rejection from '#lib/form/rejection.svelte';
  import { untrack } from 'svelte';
  import type { AnyResourceList } from '../../define';
  import { createEditor } from './editor';

  let {
    list,
    onCreated,
    onCancel,
  }: {
    list: AnyResourceList;
    /** Called with the new item's id once it is created. */
    onCreated: (id: string) => void;
    onCancel: () => void;
  } = $props();

  // Its own, so that the page's editor isn't busy while it creates
  let busy = useBusy().nest();

  // A new one only for another list, as in `editor/page.svelte`
  let editor = $derived.by(() => {
    const current = list;
    return untrack(() => createEditor(current, busy));
  });

  let Editor = $derived(editor.component);
  let title = $derived(editor.title || 'Add new');
  let create = $derived(editor.withBusy.create);
  let rejection = $derived(editor.fields.rejection);

  let onSubmit = async () => {
    let id = await create?.();
    if (id) {
      onCreated(id);
    }
  };
</script>

<Card width="fit">
  <Form {onSubmit}>
    <Header {title}></Header>
    {#if rejection}
      <Rejection label={rejection} />
    {/if}
    <div class="editor">
      <Editor {editor} />
    </div>
    <Actions>
      <Button label="Cancel" onClick={onCancel} />
      <Button type="submit" label="Add" />
    </Actions>
  </Form>
</Card>

<style lang="scss">
  .editor {
    margin: -10px;
  }
</style>
