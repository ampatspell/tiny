import { ResourceEditor } from '@tiny/backend/resources/editor.svelte';
import type { ResourceEditorData } from '@tiny/backend/resources/define';
import { files } from '@tiny/backend/files.svelte';
import { getter } from '@tiny/backend/utils/options.svelte';
import Page from './page.svelte';
import { FilesGridLayout } from '@tiny/backend/files-grid/layout.svelte';
import { createGallery, deleteGallery, saveGallery, type Gallery } from './galleries.remote';
import { notBlank, optionalPermalink } from '@tiny/backend/fields/models/validator.svelte';
import { slug } from '@tiny/backend/utils/string';
import { images, run } from '@tiny/backend/utils/utils';
import { useAction } from '@tiny/backend/utils/action.svelte';
import { resolve } from '$app/paths';

const transform = (data: ResourceEditorData<Gallery>) => {
  return {
    ...data,
    // Only what a file added in the editor has too
    files: data.files.map(({ id, name, position, file }) => {
      return { id, name, position, file: files.asUniversal(file) };
    }),
  };
};

type GalleryValues = ReturnType<typeof transform>;

export class GalleryEdit extends ResourceEditor<Gallery, GalleryValues> {
  protected readonly transform = transform;
  readonly component = Page;
  readonly title = $derived(this.data.name);

  readonly fields = this.define(({ string, array }) => {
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

    let files;
    if (!this.isNew) {
      files = array('files', ({ file, string, number }) => {
        return {
          name: string('name'),
          position: number('position'),
          file: file('file', {
            accept: images,
            variant: '400x400',
            isRequired: true,
            didUpdate: ({ field, after }) => {
              this.fields.record.files?.itemForField(field)?.record.name.update(after?.basename ?? '');
            },
          }),
        };
      });
    }

    return {
      name,
      permalink,
      files,
    };
  });

  readonly layout = new FilesGridLayout({
    field: getter(() => this.fields.record.files),
  });

  protected readonly create = async () => {
    return await createGallery(this.fields.serialized.all);
  };

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      const { files, ...rest } = dirty;
      await saveGallery({
        ...rest,
        files: await this.layout.uploadFiles(files),
        id,
      });
    }
  };

  protected readonly destroy = async (id: string) => {
    await deleteGallery({ id });
  };

  readonly frontend = run(() => {
    const permalink = this.fields.record.permalink;
    return useAction({
      isDisabled: getter(() => permalink.isDirty),
      action: getter(() => {
        const value = permalink.value;
        if (value) {
          return resolve('/galleries/[permalink]', { permalink: value });
        }
      }),
    });
  });
}
