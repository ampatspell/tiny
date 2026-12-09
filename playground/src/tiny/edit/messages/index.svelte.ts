import { EntityEditor } from '@tiny/admin/entities/editor.svelte';
import Edit from './edit.svelte';
import { withDataFields } from '@tiny/admin/fields/index.svelte';
import { getter } from '@tiny/admin/utils/options.svelte';
import { resolve } from '$app/paths';

export class MessagesEdit extends EntityEditor<'messages'> {
  readonly component = Edit;

  // TODO: remove
  readonly admin = resolve('/_admin/(nav)/[entity]', { entity: 'messages' });

  readonly fields = withDataFields({ data: getter(() => this.data) }).define(({ string }) => {
    return {
      message: string('message'),
    };
  });

  // ask for fields
  readonly isDirty = $derived(this.fields.isDirty);
  readonly rollback = () => this.fields.rollback();

  readonly save = async () => {};

  readonly isSaving = false;
}
