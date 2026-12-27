import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import type { KnownErrors } from '@ampatspell/tiny/fields/models/errors';
import Page from './page.svelte';
import { save__Name__, type __Name__ } from './__name__.remote';

export class __Name__Editor extends ResourceEditor<__Name__> {
  readonly page = Page;
  readonly title = $derived(this.resource.label);

  readonly fields = this.define(() => ({}));

  /** Which field an error that `save` fails with is about, such as `{ field: 'title' }`. None yet. */
  protected readonly knownErrors: KnownErrors<__Name__Editor> = () => undefined;

  protected readonly create = undefined;

  protected readonly save = async () => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      await this.withKnownErrors(() => save__Name__(dirty));
    }
  };

  protected readonly destroy = undefined;
}
