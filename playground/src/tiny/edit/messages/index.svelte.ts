import { EntityEditor } from '@tiny/admin/entities/editor.svelte';
import Edit from './edit.svelte';
import { withDataFields } from '@tiny/admin/fields/index.svelte';
import { getter } from '@tiny/admin/utils/options.svelte';

export class MessagesEdit extends EntityEditor<'messages'> {
  readonly component = Edit;

  readonly fields = withDataFields({ data: getter(() => this.data) }).define(({ string }) => {
    return {
      message: string('message'),
    };
  });
}
