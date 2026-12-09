import { EntityEditor } from '@tiny/admin/entities/editor.svelte';
import Edit from './edit.svelte';

export class MessagesEdit extends EntityEditor<'messages'> {
  readonly component = Edit;
  readonly fields = this.define(({ string }) => ({
    message: string('message'),
  }));
  readonly save = async () => {};
}
