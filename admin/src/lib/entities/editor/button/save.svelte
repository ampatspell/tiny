<script lang="ts">
  import Busy from '#lib/button/specific/busy.svelte';
  import type { EntityEditor } from '#lib/entities/editor.svelte.js';

  let {
    editor,
  }: {
    editor: EntityEditor;
  } = $props();

  let onClick = () => editor.withBusy.save();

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

{#if editor.isDirty || isBusy}
  <Busy label="Save" {onClick} />
{/if}
