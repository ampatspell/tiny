<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import Button from '#lib/button/button.svelte';
  import Busy from '#lib/button/specific/busy.svelte';
  import Card from '#lib/card.svelte';
  import Actions from '#lib/form/actions.svelte';
  import Form from '#lib/form/form.svelte';
  import Header from '#lib/form/header.svelte';
  import Title from '#lib/header/title.svelte';
  import type { ListResource } from '../../define';

  let {
    resource,
    onCreated,
    onCancel,
  }: {
    resource: ListResource;
    /** Called with the new item's id once it is created. */
    onCreated: (id: string) => void;
    onCancel: () => void;
  } = $props();

  // Its own, so that the page's editor isn't busy while it creates
  let busy = useBusy().nest();

  let editor = $derived.by(() => {
    const defaults = resource.edit.defaults;
    if (!defaults) {
      throw new Error(`[tiny] Resource '${resource.name}' has no edit.defaults: its items can't be added`);
    }
    return new resource.edit.editor({
      resource,
      data: {
        ...defaults,
        id: undefined,
      },
      busy,
    });
  });

  let Editor = $derived(editor.component);
  let title = $derived(editor.title || 'Add new');
  let create = $derived(editor.withBusy.create);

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
