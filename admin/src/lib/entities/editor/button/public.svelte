<script lang="ts">
  import type { EntityEditor } from '#lib/entities/editor.svelte.js';
  import PublicButton from '#lib/button/specific/public.svelte';

  let {
    editor,
  }: {
    editor: EntityEditor;
  } = $props();

  let route = $derived(editor.frontend);
</script>

<PublicButton {route} />
