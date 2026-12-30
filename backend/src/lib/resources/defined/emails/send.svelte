<script lang="ts">
  import { isHttpError } from '@sveltejs/kit';
  import { useCurrentUser } from '#lib/auth/utils.svelte.js';
  import { useBusy } from '#lib/busy.svelte.js';
  import { useConfirm } from '#lib/confirm.js';
  import { ErrorCode, hasErrorCode } from '#lib/errors.js';
  import Button from '#lib/header/button.svelte';
  import TablerMail from '#lib/icons/tabler--mail.svelte';
  import { sendTestEmail } from './emails.remote';
  import type { EmailEditor } from './emails.svelte';

  let { editor }: { editor: EmailEditor } = $props();

  let busy = useBusy();
  let confirm = useConfirm();
  let user = useCurrentUser();

  let label = $derived.by(() => {
    let email = user.current?.email;
    if (email) {
      return `Send a test email to ${email}`;
    }
    return 'Send a test email';
  });

  /** Sends the email to the signed-in admin: what came of it, where it went or why it didn't. */
  let send = async (id: string) => {
    try {
      let { to, isDelivered } = await sendTestEmail(id);
      if (!isDelivered) {
        return {
          title: 'Only logged',
          description: `It wasn't sent to ${to}: the server's log says why.`,
        };
      }
      return {
        title: 'Sent',
        description: `To ${to}, with its sample props.`,
      };
    } catch (err) {
      if (isHttpError(err) && hasErrorCode(err.body, ErrorCode.emailNotSent)) {
        return {
          title: "Couldn't send it",
          description: err.body.message,
        };
      }
      throw err;
    }
  };

  let onClick = async (reference: HTMLElement) => {
    if (busy.isBusy) {
      return;
    }
    let result = await busy.with(() => send(editor.id));
    await confirm({
      reference,
      ...result,
      confirm: 'Done',
      cancel: false,
    });
  };
</script>

<Button {label} icon={TablerMail} {onClick} isDisabled={busy.isBusy} />
