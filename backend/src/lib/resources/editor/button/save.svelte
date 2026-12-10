<script lang="ts">
  import Busy from '#lib/button/specific/busy.svelte';
  import type { ResourceEditor } from '#lib/resources/editor.svelte.js';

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
    if (editor.isDirty) {
      if (e.key === 'Enter' && e.metaKey === true) {
        await onClick();
      }
    }
  };

  let isBusy = $derived(editor.isSaving);
</script>

<svelte:document {onkeydown} />

{#if save && (editor.isDirty || isBusy)}
  <Busy label="Save" {onClick} />
{/if}
