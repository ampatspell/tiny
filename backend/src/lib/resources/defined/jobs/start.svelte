<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import { useConfirm } from '#lib/confirm.js';
  import { ErrorCode, isErrorCode } from '#lib/errors.js';
  import Button from '#lib/header/button.svelte';
  import TablerPlayerPlay from '#lib/icons/tabler--player-play.svelte';
  import TablerRefresh from '#lib/icons/tabler--refresh.svelte';
  import { startJobAgain } from './jobs.remote';
  import type { JobEditor } from './jobs.svelte';

  let { editor }: { editor: JobEditor } = $props();

  let busy = useBusy();
  let confirm = useConfirm();

  let onClick = async (reference: HTMLElement) => {
    if (busy.isBusy) {
      return;
    }
    try {
      await busy.with(() => startJobAgain(editor.id));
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
</script>

{#if !editor.isActive}
  {#if editor.isWaiting}
    <Button label="Start now" icon={TablerPlayerPlay} {onClick} isDisabled={busy.isBusy} />
  {:else}
    <Button label="Start again" icon={TablerRefresh} {onClick} isDisabled={busy.isBusy} />
  {/if}
{/if}
