import { ResourceEditor } from '@tiny/admin/resources/editor.svelte';
import Edit from './edit.svelte';
import { createGallery, deleteGallery, saveGallery, type Gallery } from './galleries.remote';
import { notBlank, optionalPermalink } from '@tiny/admin/fields/models/validator.svelte';
import { slug } from '@tiny/admin/utils/string';

export class GalleryEdit extends ResourceEditor<Gallery> {
  readonly component = Edit;
  readonly title = $derived(this.data.title);
  readonly fields = this.define(({ string }) => {
    const title = string('title', {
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

    return {
      title,
      permalink,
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
