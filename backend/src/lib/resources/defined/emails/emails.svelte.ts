import { ResourceEditor } from '../../editor.svelte';
import type { EmailSample } from './emails.remote';
import Page from './page.svelte';
import SendTest from './send-test.svelte';

/**
 * Shows one of the app's emails, rendered with its sample props: read only, with nothing to save or delete, and a
 * button that sends it to the signed-in admin.
 */
export class EmailEdit extends ResourceEditor<EmailSample> {
  readonly component = Page;
  readonly accessories = SendTest;
  readonly title = $derived(this.data.subject || this.data.id || '');

  /** The email, as rendered on the server. */
  readonly email = $derived(this.data);

  readonly fields = this.define(() => ({}));

  protected readonly create = undefined;
  protected readonly save = async () => {};
  protected readonly destroy = undefined;
}
