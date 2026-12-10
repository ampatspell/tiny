import { ResourceEditor } from '@tiny/backend/resources/editor.svelte';
import Edit from './edit.svelte';
import { saveMessage, type Messages } from './messages.remote';

export class MessagesEdit extends ResourceEditor<Messages> {
  readonly component = Edit;
  readonly title = $derived(this.resource.label);

  readonly fields = this.define(({ string }) => ({
    label: string('label'),
  }));

  protected readonly create = undefined;

  protected readonly save = async () => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      await saveMessage(dirty);
    }
  };

  protected readonly destroy = undefined;
}
