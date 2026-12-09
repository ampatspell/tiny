import { ResourceEditor } from '@tiny/admin/resources/editor.svelte';
import Edit from './edit.svelte';
import { createGallery, deleteGallery, saveGallery, type Gallery } from './galleries.remote';
import { notBlank, optionalPermalink } from '@tiny/admin/fields/models/validator.svelte';
import { slug } from '@tiny/admin/utils/string';
import { images } from '@tiny/admin/utils/utils';

export class GalleryEdit extends ResourceEditor<Gallery> {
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
