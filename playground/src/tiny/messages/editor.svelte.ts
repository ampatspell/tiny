import { ResourceEditor } from '@tiny/admin/resources/editor.svelte';
import Edit from './edit.svelte';
import type { Message } from './messages.remote';

export class MessagesEdit extends ResourceEditor<Message> {
  readonly editor = Edit;
  readonly title = $derived(this.data.message);
  readonly fields = this.define(({ string }) => ({
    message: string('message'),
  }));
}
