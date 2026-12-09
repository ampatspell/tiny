import { Model } from '../utils/options.svelte.ts';
import { files, type LocalFile, type UniversalFile } from '../files.svelte.ts';
import type { ArrayField, ArrayFieldItem, Entry } from '../fields/fields/array.svelte.ts';
import type { Data } from '../fields/models/types.svelte.ts';
import { images } from '../utils/utils.ts';

export type FilesGridEntry = Entry & {
  name: string;
  position: number;
  file: UniversalFile | undefined;
};

export type FilesGridLayoutOptions<T extends FilesGridEntry, R extends Data> = {
  field: ArrayField<T, R> | undefined;
};

export class FilesGridLayout<T extends FilesGridEntry = FilesGridEntry, R extends Data = Data> extends Model<
  FilesGridLayoutOptions<T, R>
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
