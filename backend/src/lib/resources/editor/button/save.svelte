<script lang="ts">
  import Busy from '#lib/button/specific/busy.svelte';
  import type { ResourceEditor } from '#lib/resources/editor.svelte.js';
  import { isShortcut } from '#lib/utils/dom.js';

  let {
    editor,
  }: {
    editor: ResourceEditor;
  } = $props();

  let save = $derived(editor.withBusy.save);

  let onClick = () => {
    return save?.();
  };

  let onkeydown = async (e: KeyboardEvent) => {
    if (editor.isDirty && isShortcut(e, 'Enter')) {
      // A focused button would be pressed too
      e.preventDefault();
      await onClick();
    }
  };

  let isBusy = $derived(editor.isSaving);
  let isShown = $derived.by(() => {
    if (!save) {
      return false;
    }
    return editor.isDirty || isBusy;
  });
</script>

<svelte:document {onkeydown} />

{#if isShown}
  <Busy label="Save" {onClick} />
{/if}
