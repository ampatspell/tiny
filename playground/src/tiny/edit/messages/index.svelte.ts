import { EntityEditor } from '@tiny/admin/entities/editor.svelte';
import Edit from './edit.svelte';
import { resolve } from '$app/paths';

export class MessagesEdit extends EntityEditor<'messages'> {
  readonly component = Edit;

  // TODO: remove
  readonly admin = resolve('/_admin/(nav)/[entity]', { entity: 'messages' });

  readonly fields = this.define(({ string }) => ({
    message: string('message'),
  }));

  readonly save = async () => {};

  readonly isSaving = false;
}
