import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import Page from './page.svelte';
import { createListItem, deleteListItem, saveListItem, type ListItem } from './list.remote';

export class ListItemEdit extends ResourceEditor<ListItem> {
  readonly component = Page;
  readonly title = $derived(this.data.id ?? this.resource.label);

  readonly fields = this.define(() => ({}));

  protected readonly create = async () => {
    return await createListItem(this.fields.serialized.all);
  };

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      await saveListItem({ ...dirty, id });
    }
  };

  protected readonly destroy = async (id: string) => {
    await deleteListItem({ id });
  };
}
