<script lang="ts">
  import { isHttpError } from '@sveltejs/kit';
  import { useCurrentUser } from '#lib/auth/utils.svelte.js';
  import { useBusy } from '#lib/busy.svelte.js';
  import { ErrorCode, hasErrorCode } from '#lib/errors.js';
  import { useFloaters } from '#lib/floating/floaters/model.svelte.js';
  import { confirm } from '#lib/floating/layout/confirmation.svelte';
  import TablerMail from '#lib/icons/tabler--mail.svelte';
  import Light from '#lib/resources/editor/button/light.svelte';
  import { sendTestEmail } from './emails.remote';
  import type { EmailEdit } from './emails.svelte';

  let { editor }: { editor: EmailEdit } = $props();

  let busy = useBusy();
  let floaters = useFloaters();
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
      let to = await sendTestEmail(id);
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
    let id = editor.id;
    if (!id || busy.isBusy) {
      return;
    }
    let result = await busy.with(() => send(id));
    await confirm({
      floaters,
      reference,
      ...result,
      confirm: 'Done',
      cancel: false,
    });
  };
</script>

<Light {label} icon={TablerMail} {onClick} isDisabled={busy.isBusy} />
