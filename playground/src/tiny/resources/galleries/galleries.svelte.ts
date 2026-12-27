import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import { ResourceList } from '@ampatspell/tiny/resources/list.svelte';
import type { ResourceDefaults } from '@ampatspell/tiny/resources/define';
import { isErrorCode } from '@ampatspell/tiny/errors';
import type { KnownErrors } from '@ampatspell/tiny/fields/models/errors';
import { files } from '@ampatspell/tiny/files.svelte';
import { getter } from '@ampatspell/tiny/utils/options';
import Page from './page.svelte';
import Add from './add.svelte';
import { createFilesGridLayout } from '@ampatspell/tiny/files-grid/layout.svelte';
import { createGallery, deleteGallery, saveGallery, type Gallery, type GallerySummary } from './galleries.remote';
import { notBlank, optionalPermalink } from '@ampatspell/tiny/fields/models/validator.svelte';
import { slug } from '@ampatspell/tiny/utils/string';
import { images, run } from '@ampatspell/tiny/utils/utils';
import { aspectRatioItems } from '@ampatspell/tiny/utils/aspect-ratio';
import { createAction } from '@ampatspell/tiny/utils/action.svelte';
import { resolve } from '$app/paths';

const transform = (data: Gallery) => {
  return {
    ...data,
    files: data.files.map((row) => {
      return { ...row, file: files.asUniversal(row.file) };
    }),
  };
};

type GalleryValues = ReturnType<typeof transform>;

/** The galleries in the sidebar, each by its name and permalink, and a new one's data. */
export class GalleriesList extends ResourceList<GallerySummary, Gallery> {
  readonly defaults: ResourceDefaults<Gallery> = {
    name: '',
    permalink: '',
    aspectRatio: '3x2',
    description: '',
    files: [],
  };

  readonly label = (item: GallerySummary) => {
    return { label: item.name, description: item.permalink };
  };
}

export class GalleryEdit extends ResourceEditor<Gallery, GalleryValues> {
  protected readonly transform = transform;
  readonly component = Page;
  readonly addComponent = Add;
  readonly title = $derived(this.data.name);

  readonly fields = this.define(({ string, dropdown, array }) => {
    const name = string('name', {
      label: 'Gallery name',
      autofocus: this.isNew,
      didUpdate: ({ after }) => {
        this.fields.record.permalink.update(slug(after, { replacement: '-' }));
      },
      validator: notBlank,
    });

    const permalink = string('permalink', {
      description: 'Part after /galleries in public URL',
      validator: optionalPermalink,
    });

    const aspectRatio = dropdown('aspectRatio', {
      description: 'The one most of the photos have',
      items: aspectRatioItems,
      identifier: 'value',
    });

    const description = string('description', {
      description: 'Shown above the photos on the public page',
      type: 'textarea',
      rows: 'fill',
      format: 'markdown',
    });

    const files = array('files', ({ file, string, number }) => {
      return {
        name: string('name'),
        position: number('position'),
        file: file('file', {
          accept: images,
          variant: '400x400',
          isRequired: true,
          didUpdate: ({ field, after }) => {
            this.fields.record.files.itemForField(field)?.record.name.update(after?.basename ?? '');
          },
        }),
      };
    });

    return {
      name,
      permalink,
      aspectRatio,
      description,
      files,
    };
  });

  readonly layout = createFilesGridLayout({
    field: getter(() => this.fields.record.files),
  });

  protected readonly knownErrors: KnownErrors<GalleryEdit> = (error) => {
    if (isErrorCode(error, 'permalink-taken')) {
      return { field: 'permalink' };
    }
  };

  protected readonly create = async (id: string) => {
    const { name, permalink, aspectRatio, description } = this.fields.serialized.all;
    await this.withKnownErrors(() => createGallery({ id, name, permalink, aspectRatio, description }));
  };

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      const { files, ...rest } = dirty;
      const uploaded = await this.layout.uploadFiles(files);
      await this.withKnownErrors(() => saveGallery({ ...rest, files: uploaded, id }));
    }
  };

  protected readonly destroy = async (id: string) => {
    await deleteGallery({ id });
  };

  readonly frontend = run(() => {
    const permalink = this.fields.record.permalink;
    return createAction({
      isDisabled: getter(() => permalink.isDirty),
      action: getter(() => {
        const value = permalink.value;
        if (value) {
          return resolve('/galleries/[permalink]/[[index]]', { permalink: value });
        }
      }),
    });
  });
}
