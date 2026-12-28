<script lang="ts">
  import { setBusy } from '#lib/busy.svelte.js';
  import Button from '#lib/button/button.svelte';
  import Card from '#lib/card.svelte';
  import Actions from '#lib/form/actions.svelte';
  import Content from '#lib/form/content/content.svelte';
  import Rejection from '#lib/form/content/rejection.svelte';
  import Form from '#lib/form/form.svelte';
  import Header from '#lib/form/header.svelte';
  import { tabbableIn, takeFocus } from '#lib/utils/focus.js';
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
  let busy = setBusy();

  // A new one only for another list, as in `editor/page.svelte`
  let editor = $derived.by(() => {
    const current = list;
    return untrack(() => createEditor(current, busy));
  });

  let Editor = $derived(editor.page);
  let Add = $derived(editor.add);
  let title = $derived(editor.title || 'Add new');
  let create = $derived(editor.withBusy.create);

  let onSubmit = async () => {
    let id = await create?.();
    if (id) {
      onCreated(id);
    }
  };

  // Unless a field has it already, with its `autofocus`
  let focus = (element: HTMLElement) => {
    if (!element.contains(document.activeElement)) {
      tabbableIn(element)[0]?.focus({ preventScroll: true });
    }
  };
</script>

<div role="dialog" aria-label={title} tabindex="-1" {@attach takeFocus(focus)}>
  <Card width="fit">
    <Form {onSubmit}>
      <Header {title} />
      <Rejection model={editor.fields} />
      {#if Add}
        <Content>
          <Add {editor} />
        </Content>
      {:else}
        <div class="editor">
          <Editor {editor} />
        </div>
      {/if}
      <Actions>
        <Button variant="light" label="Cancel" onClick={onCancel} />
        <Button type="submit" label="Add" />
      </Actions>
    </Form>
  </Card>
</div>

<style lang="scss">
  .editor {
    margin: -10px;
  }
</style>
