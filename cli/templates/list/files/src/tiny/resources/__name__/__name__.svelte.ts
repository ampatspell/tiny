import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import { ResourceList } from '@ampatspell/tiny/resources/list.svelte';
import type { ResourceDefaults } from '@ampatspell/tiny/resources/define';
import type { KnownErrors } from '@ampatspell/tiny/fields/models/errors';
import __Item__Page from './page.svelte';
import { create__Item__, delete__Item__, save__Item__, type __Item__, type __Item__Summary } from './__name__.remote';

/** The __name__ in the sidebar, each by its id, and a new one's data. */
export class __Name__List extends ResourceList<__Item__Summary, __Item__> {
  readonly defaults: ResourceDefaults<__Item__> = {};
}

export class __Item__Edit extends ResourceEditor<__Item__> {
  readonly component = __Item__Page;
  readonly title = $derived(this.isNew ? this.resource.label : this.data.id);

  readonly fields = this.define(() => ({}));

  /** Which field an error that `create` or `save` fails with is about, such as `{ field: 'title' }`. None yet. */
  protected readonly knownErrors: KnownErrors<__Item__Edit> = () => undefined;

  protected readonly create = async (id: string) => {
    await this.withKnownErrors(() => create__Item__({ ...this.fields.serialized.all, id }));
  };

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      await this.withKnownErrors(() => save__Item__({ ...dirty, id }));
    }
  };

  protected readonly destroy = async (id: string) => {
    await delete__Item__({ id });
  };
}
