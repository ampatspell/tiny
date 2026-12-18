import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import { requiredEmail } from '@ampatspell/tiny/fields/models/validator.svelte';
import { ErrorCode, isErrorCode } from '@ampatspell/tiny/errors';
import Page from './page.svelte';
import { getEmailTaken, saveEmailTaken } from './email-taken.remote';

type EmailTaken = Awaited<ReturnType<typeof getEmailTaken>>;

/** An editor whose save always fails with a 409, to see what the admin makes of it, at `/_admin/email-taken`. */
export class EmailTakenEdit extends ResourceEditor<EmailTaken> {
  readonly component = Page;
  readonly title = $derived(this.resource.label);

  readonly fields = this.define(({ string }) => ({
    email: string('email', {
      description: 'Change it and save: any email is already used',
      autocomplete: 'off',
      validator: requiredEmail,
    }),
  }));

  protected readonly create = undefined;

  protected readonly save = async () => {
    const { email } = this.fields.serialized.all;
    await this.withErrors({
      run: () => saveEmailTaken({ email }),
      onError: (error) => {
        if (isErrorCode(error, ErrorCode.emailTaken)) {
          return { field: 'email' };
        }
      },
    });
  };

  protected readonly destroy = undefined;
}
