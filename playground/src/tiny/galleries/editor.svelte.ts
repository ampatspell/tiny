import { ResourceEditor } from '@tiny/admin/resources/editor.svelte';
import type { ResourceEditorData } from '@tiny/admin/resources/define';
import { files } from '@tiny/admin/files.svelte';
import { getter } from '@tiny/admin/utils/options.svelte';
import Edit from './edit.svelte';
import { FilesGridLayout } from '@tiny/admin/files-grid/layout.svelte';
import { createGallery, deleteGallery, saveGallery, type Gallery } from './galleries.remote';
import { notBlank, optionalPermalink } from '@tiny/admin/fields/models/validator.svelte';
import { slug } from '@tiny/admin/utils/string';
import { images } from '@tiny/admin/utils/utils';

const transform = (data: ResourceEditorData<Gallery>) => {
  return {
    ...data,
    // Only what a file added in the editor has too
    files: data.files.map(({ id, name, position, file }) => {
      return { id, name, position, file: files.asUniversal(file) };
    }),
  };
};

type GalleryFilesChanges = NonNullable<NonNullable<GalleryEdit['fields']['serialized']['dirty']>['files']>;

/** Uploads a picked file, for `saveGallery` to store by its id. */
const upload = async (file: File) => {
  const stored = await files.upload(file);
  return stored.id;
};

/** Uploads the files picked for the gallery's added and changed files, for `saveGallery` to store by their ids. */
const uploadFiles = async (changes: GalleryFilesChanges | undefined) => {
  if (!changes) {
    return;
  }
  return await Promise.all(
    changes.map(async (change) => {
      if (change.state === 'added') {
        const { file, ...rest } = change;
        if (!file.file) {
          throw new Error(`Gallery file "${rest.name}" has no file to upload`);
        }
        return { ...rest, fileId: await upload(file.file) };
      } else if (change.state === 'updated') {
        const { file, ...rest } = change;
        if (file?.file) {
          return { ...rest, fileId: await upload(file.file) };
        }
        return rest;
      } else {
        return change;
      }
    }),
  );
};

type GalleryValues = ReturnType<typeof transform>;

export class GalleryEdit extends ResourceEditor<Gallery, GalleryValues> {
  protected readonly transform = transform;
  readonly component = Edit;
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
            variant: 'small',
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
      await saveGallery({ ...rest, files: await uploadFiles(files), id });
    }
  };

  protected readonly destroy = async (id: string) => {
    await deleteGallery({ id });
  };
}
