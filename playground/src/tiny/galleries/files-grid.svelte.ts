import { Model } from '@tiny/admin/utils/options.svelte';
import { files, type LocalFile, type UniversalFile } from '@tiny/admin/files.svelte';
import type { ArrayField, ArrayFieldItem, Entry } from '@tiny/admin/fields/fields/array.svelte';
import type { Data } from '@tiny/admin/fields/models/types.svelte';
import { images } from '@tiny/admin/utils/utils';

export type FilesGridEntry = Entry & {
  name: string;
  position: number;
  file: UniversalFile | undefined;
};

export type FilesGridOptions<T extends FilesGridEntry, R extends Data> = {
  field: ArrayField<T, R> | undefined;
};

export class FilesGrid<T extends FilesGridEntry = FilesGridEntry, R extends Data = Data> extends Model<
  FilesGridOptions<T, R>
> {
  readonly field = $derived.by(() => this.opts.field);
  readonly items = $derived.by(() => this.field?.items ?? []);
  readonly existing = $derived.by(() => this.field?.existing ?? []);

  private _selected = $state<ArrayFieldItem<T, R>>();

  // Drops an item no longer in the field, like a removed new file
  readonly selected = $derived.by(() => {
    const selected = this._selected;
    if (selected && this.items.includes(selected)) {
      return selected;
    }
    return undefined;
  });

  readonly onSelect = (item: ArrayFieldItem<T, R> | undefined) => {
    this._selected = item;
  };

  readonly onFiles = (added: LocalFile[]) => {
    const field = this.field;
    if (!field) {
      return;
    }
    let position = field.items.length;
    for (const file of added) {
      field.add({ name: file.basename, position: position++, file } as T);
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

  readonly onClear = () => {
    this.field?.clear();
  };

  readonly onRestore = () => {
    this.field?.restore();
  };
}
