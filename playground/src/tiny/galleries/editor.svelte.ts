import { ResourceEditor } from '@tiny/admin/resources/editor.svelte';
import Edit from './edit.svelte';
import { deleteGallery, type Gallery } from './galleries.remote';

export class GalleryEdit extends ResourceEditor<Gallery> {
  readonly component = Edit;
  readonly title = $derived(this.data.title);
  readonly fields = this.define(({ string }) => ({
    title: string('title'),
    permalink: string('permalink'),
  }));

  protected readonly save = async () => {
    // await saveGallery(this.serialized);
  };

  protected readonly destroy = async () => {
    await deleteGallery(this.data);
  };
}
