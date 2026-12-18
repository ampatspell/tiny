import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import { ResourceList } from '@ampatspell/tiny/resources/list.svelte';
import type { ResourceDefaults, ResourceItem } from '@ampatspell/tiny/resources/define';
import type { KnownErrors } from '@ampatspell/tiny/fields/models/errors';
import Page from './page.svelte';
import { create__Name__Item, delete__Name__Item, save__Name__Item, type __Name__Item } from './__name__.remote';

/** The __name__ items in the sidebar, each by its id, and a new one's data. */
export class __Name__List extends ResourceList<ResourceItem, __Name__Item> {
  readonly defaults: ResourceDefaults<__Name__Item> = {};
}

export class __Name__ItemEdit extends ResourceEditor<__Name__Item> {
  readonly component = Page;
  readonly title = $derived(this.data.id ?? this.resource.label);

  readonly fields = this.define(() => ({}));

  /** Which field an error that `create` or `save` fails with is about, such as `{ field: 'title' }`. None yet. */
  protected readonly knownErrors: KnownErrors<__Name__ItemEdit> = () => undefined;

  protected readonly create = async () => {
    return await this.withKnownErrors(() => create__Name__Item(this.fields.serialized.all));
  };

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      await this.withKnownErrors(() => save__Name__Item({ ...dirty, id }));
    }
  };

  protected readonly destroy = async (id: string) => {
    await delete__Name__Item({ id });
  };
}
