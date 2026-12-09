import { ResourceEditor } from '@tiny/admin/resources/editor.svelte';
import type { ResourceEditorData } from '@tiny/admin/resources/define';
import { files, type LocalFile } from '@tiny/admin/files.svelte';
import Edit from './edit.svelte';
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

  readonly onFiles = (added: LocalFile[]) => {
    const field = this.fields.record.files;
    if (!field) {
      return;
    }
    let position = field.items.length;
    for (const file of added) {
      field.add({ name: file.basename, position: position++, file });
    }
  };

  readonly onAdd = $derived.by(() => {
    return async () => {
      const picked = await files.pick.files({ accept: images });
      if (picked.status === 'picked') {
        this.onFiles(picked.models);
      }
    };
  });

  protected readonly create = async () => {
    return await createGallery(this.fields.serialized.all);
  };

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      await saveGallery({ ...dirty, id });
    }
  };

  protected readonly destroy = async (id: string) => {
    await deleteGallery({ id });
  };
}
