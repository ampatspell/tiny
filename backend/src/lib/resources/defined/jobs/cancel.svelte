<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import { useConfirm } from '#lib/confirm.js';
  import Button from '#lib/header/button.svelte';
  import TablerPlayerStop from '#lib/icons/tabler--player-stop.svelte';
  import { formatTimestamp } from '#lib/utils/time.js';
  import { cancelJob } from './jobs.remote';
  import type { JobEditor } from './jobs.svelte';

  let { editor }: { editor: JobEditor } = $props();

  let busy = useBusy();
  let confirm = useConfirm();
  // Shown until it has ended, as it may take a while to
  let isCancelling = $derived(editor.job.status === 'cancelling');

  /** Asks first if it's a run by its `every`, as what's cancelled is only the next one. */
  let isConfirmed = async (reference: HTMLElement) => {
    let { every, startsAt } = editor.job;
    if (editor.isActive || every === null || startsAt === null) {
      return true;
    }
    return await confirm({
      reference,
      title: 'Cancel its next run?',
      description: `It's due ${formatTimestamp(startsAt)}. Those after it run as usual.`,
      confirm: 'Cancel it',
      cancel: 'Keep it',
    });
  };

  let onClick = async (reference: HTMLElement) => {
    if (busy.isBusy || !(await isConfirmed(reference))) {
      return;
    }
    await busy.with(() => cancelJob(editor.id));
  };
</script>

{#if editor.isActive || editor.isDue}
  <Button label="Cancel" icon={TablerPlayerStop} {onClick} isDisabled={busy.isBusy || isCancelling} />
{/if}
