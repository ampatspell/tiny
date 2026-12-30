<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import { useConfirm } from '#lib/confirm.js';
  import { ErrorCode, isErrorCode } from '#lib/errors.js';
  import Button from '#lib/header/button.svelte';
  import TablerPlayerPlay from '#lib/icons/tabler--player-play.svelte';
  import TablerPlayerSkipBack from '#lib/icons/tabler--player-skip-back.svelte';
  import TablerRefresh from '#lib/icons/tabler--refresh.svelte';
  import { startJobAgain } from './jobs.remote';
  import type { JobEditor } from './jobs.svelte';

  let { editor }: { editor: JobEditor } = $props();

  let busy = useBusy();
  let confirm = useConfirm();

  let start = async (reference: HTMLElement, isStartingOver: boolean) => {
    try {
      await busy.with(() => startJobAgain({ id: editor.id, isStartingOver }));
    } catch (err) {
      if (!isErrorCode(err, ErrorCode.jobNotStarted)) {
        throw err;
      }
      await confirm({
        reference,
        title: "Can't start it",
        description: err.body.reason,
        confirm: 'Done',
        cancel: false,
      });
    }
  };

  let onStart = async (reference: HTMLElement) => {
    if (!busy.isBusy) {
      await start(reference, false);
    }
  };

  let onStartOver = async (reference: HTMLElement) => {
    if (busy.isBusy) {
      return;
    }
    let isConfirmed = await confirm({
      reference,
      title: 'Start over?',
      description: 'It does all its steps again, those that are done too, such as emails it has sent already.',
      confirm: 'Start over',
    });
    if (isConfirmed) {
      await start(reference, true);
    }
  };
</script>

{#if !editor.isActive}
  {#if editor.hasStepsLeft}
    <Button label="Start over" icon={TablerPlayerSkipBack} onClick={onStartOver} isDisabled={busy.isBusy} />
  {/if}
  {#if editor.isWaiting}
    <Button label="Start now" icon={TablerPlayerPlay} onClick={onStart} isDisabled={busy.isBusy} />
  {:else}
    <Button label="Start again" icon={TablerRefresh} onClick={onStart} isDisabled={busy.isBusy} />
  {/if}
{/if}
