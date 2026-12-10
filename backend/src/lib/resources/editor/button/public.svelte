<script lang="ts">
  import type { ResourceEditor } from '#lib/resources/editor.svelte.js';
  import PublicButton from '#lib/button/specific/public.svelte';

  let {
    editor,
  }: {
    editor: ResourceEditor;
  } = $props();

  let route = $derived(editor.frontend);
  $effect(() => console.log(route));
</script>

<PublicButton {route} />
