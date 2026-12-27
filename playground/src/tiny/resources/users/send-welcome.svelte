<script lang="ts">
  import { useBusy } from '@ampatspell/tiny/busy.svelte';
  import { useConfirm } from '@ampatspell/tiny/confirm';
  import Button from '@ampatspell/tiny/header/button.svelte';
  import TablerMail from '@ampatspell/tiny/icons/tabler--mail.svelte';
  import { sendWelcome } from './users.remote';
  import type { UserEdit } from './users.svelte';

  let { editor }: { editor: UserEdit } = $props();

  let busy = useBusy();
  let confirm = useConfirm();

  let onClick = async (reference: HTMLElement) => {
    let id = editor.id;
    if (!id) {
      return;
    }
    let ok = await confirm({
      reference,
      title: 'Send the welcome email?',
      description: `To ${editor.title}, as when they signed up.`,
      confirm: 'Send',
    });
    if (ok) {
      let to = await busy.with(() => sendWelcome({ id }));
      await confirm({ reference, title: 'Sent', description: `To ${to}.`, confirm: 'Done', cancel: false });
    }
  };
</script>

<Button label="Send the welcome email" icon={TablerMail} {onClick} />
