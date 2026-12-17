<script lang="ts">
  import type { ResourceEditor } from '#lib/resources/editor.svelte.js';
  import { useFloaters } from '#lib/floating/floaters/model.svelte.js';
  import { confirm } from '#lib/floating/layout/confirmation.svelte';
  import TablerCircleX from '#lib/icons/tabler--circle-x.svelte';
  import Light from './light.svelte';

  let { editor }: { editor: ResourceEditor } = $props();

  let floaters = useFloaters();
  let onClick = async (reference: HTMLElement) => {
    let ok = await confirm({
      floaters,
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
  <Light label="Discard all changes" icon={TablerCircleX} {onClick} />
{/if}
