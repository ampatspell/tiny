import { EntityEditor } from '@tiny/admin/entities/editor.svelte';
import Edit from './edit.svelte';
import type { Message } from './messages.remote';

export class MessagesEdit extends EntityEditor<Message> {
  readonly editor = Edit;
  readonly title = $derived(this.data.message);
  readonly fields = this.define(({ string }) => ({
    message: string('message'),
  }));
}
