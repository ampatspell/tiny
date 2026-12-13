import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import Page from './page.svelte';
import { create__Name__Item, delete__Name__Item, save__Name__Item, type __Name__Item } from './__name__.remote';

export class __Name__ItemEdit extends ResourceEditor<__Name__Item> {
  readonly component = Page;
  readonly title = $derived(this.data.id ?? this.resource.label);

  readonly fields = this.define(() => ({}));

  protected readonly create = async () => {
    return await create__Name__Item(this.fields.serialized.all);
  };

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      await save__Name__Item({ ...dirty, id });
    }
  };

  protected readonly destroy = async (id: string) => {
    await delete__Name__Item({ id });
  };
}
