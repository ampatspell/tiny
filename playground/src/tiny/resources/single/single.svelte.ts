import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import Page from './page.svelte';
import { saveSingle, type Single } from './single.remote';

export class SingleEdit extends ResourceEditor<Single> {
  readonly component = Page;
  readonly title = $derived(this.resource.label);

  readonly fields = this.define(() => ({}));

  protected readonly create = undefined;

  protected readonly save = async () => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      await saveSingle(dirty);
    }
  };

  protected readonly destroy = undefined;
}
