import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import { notBlank } from '@ampatspell/tiny/fields/models/validator.svelte';
import { isErrorCode } from '@ampatspell/tiny/errors';
import type { KnownErrors } from '@ampatspell/tiny/fields/models/errors';
import Page from './page.svelte';
import { getRowErrors, saveRowErrors } from './row-errors.remote';

type RowErrors = Awaited<ReturnType<typeof getRowErrors>>;

/** An editor whose save always fails, for a row's field, a row or all of the rows, at `/_admin/row-errors`. */
export class RowErrorsEdit extends ResourceEditor<RowErrors> {
  readonly component = Page;
  readonly title = $derived(this.resource.label);

  readonly fields = this.define(({ array }) => ({
    links: array('links', ({ string }) => ({
      title: string('title', {
        description: '“taken” is already used',
        validator: notBlank,
      }),
    })),
  }));

  protected readonly knownErrors: KnownErrors<RowErrorsEdit> = (error) => {
    const { links } = this.fields.record;
    if (isErrorCode(error, 'link-title-taken')) {
      return { field: links.itemForChange(error.body.index)?.record.title };
    }
    if (isErrorCode(error, 'link-used')) {
      return { item: links.itemForChange(error.body.index) };
    }
    if (isErrorCode(error, 'too-many-links')) {
      return { field: 'links' };
    }
  };

  readonly add = () => {
    this.fields.record.links.add({ id: undefined, title: '' });
  };

  protected readonly create = undefined;

  protected readonly save = async () => {
    const links = this.fields.serialized.dirty?.links;
    if (links) {
      await this.withKnownErrors(() => saveRowErrors({ links }));
    }
  };

  protected readonly destroy = undefined;
}
