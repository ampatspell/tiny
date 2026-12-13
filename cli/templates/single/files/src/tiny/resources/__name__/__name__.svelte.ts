import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import Page from './page.svelte';
import { save__Name__, type __Name__ } from './__name__.remote';

export class __Name__Edit extends ResourceEditor<__Name__> {
  readonly component = Page;
  readonly title = $derived(this.resource.label);

  readonly fields = this.define(() => ({}));

  protected readonly create = undefined;

  protected readonly save = async () => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      await save__Name__(dirty);
    }
  };

  protected readonly destroy = undefined;
}
