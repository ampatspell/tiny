<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import Button from '#lib/header/button.svelte';
  import TablerPlayerStop from '#lib/icons/tabler--player-stop.svelte';
  import { cancelJob } from './jobs.remote';
  import type { JobEditor } from './jobs.svelte';

  let { editor }: { editor: JobEditor } = $props();

  let busy = useBusy();
  // Shown until it has ended, as it may take a while to
  let isCancelling = $derived(editor.job.status === 'cancelling');

  let onClick = async () => {
    await busy.with(() => cancelJob(editor.id));
  };
</script>

{#if editor.isActive}
  <Button label="Cancel" icon={TablerPlayerStop} {onClick} isDisabled={busy.isBusy || isCancelling} />
{/if}
