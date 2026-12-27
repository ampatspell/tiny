<script lang="ts">
  import type { ResourceEditor } from '#lib/resources/editor.svelte.js';
  import { useConfirm } from '#lib/confirm.js';
  import Button from '#lib/header/button.svelte';
  import TablerCircleX from '#lib/icons/tabler--circle-x.svelte';

  let { editor }: { editor: ResourceEditor } = $props();

  let confirm = useConfirm();
  let onClick = async (reference: HTMLElement) => {
    let ok = await confirm({
      reference,
      title: 'Discard?',
      description: 'Sure you want to discard all your changes?',
      confirm: 'Discard',
    });
    if (ok) {
      editor.rollback();
    }
  };
</script>

{#if editor.isDirty}
  <Button label="Discard all changes" icon={TablerCircleX} {onClick} />
{/if}
