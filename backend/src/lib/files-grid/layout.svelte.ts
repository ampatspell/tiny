import { Model } from '../utils/options.svelte.ts';
import { files, type LocalFile, type UniversalFile } from '../files.svelte.ts';
import type { ArrayField, ArrayFieldItem, Entry } from '../fields/fields/array.svelte.ts';
import type { Data } from '../fields/models/types.svelte.ts';
import type { SerializedFileField } from '../fields/fields/file.svelte.ts';
import type { NumberFieldDefinition } from '../fields/fields/number.svelte.ts';
import { images } from '../utils/utils.ts';

export type FilesGridEntry = Entry & {
  name: string;
  position: number;
  file: UniversalFile | undefined;
};

/** An item's field definitions: `position` is set from the item's index when the grid is reordered. */
export type FilesGridDefinitions = Data & {
  position: NumberFieldDefinition;
};

/** An array item's change, as the field's `serialized.dirty` gives it, with its file field's value as `file`. */
export type FilesGridChange = { state: 'added' | 'updated' | 'deleted'; file?: SerializedFileField };

/** A change with its picked file uploaded: the file's id as `fileId`, in place of `file`. */
export type FilesGridUploadedChange<C> = C extends { state: 'added' }
  ? Omit<C, 'file'> & { fileId: string }
  : C extends { state: 'updated' }
    ? Omit<C, 'file'> & { fileId?: string }
    : C;

/** Uploads a picked file, and returns its id. */
const upload = async (file: globalThis.File) => {
  const stored = await files.upload(file);
  return stored.id;
};

export type FilesGridLayoutOptions<T extends FilesGridEntry, R extends FilesGridDefinitions> = {
  field: ArrayField<T, R> | undefined;
};

export class FilesGridLayout<
  T extends FilesGridEntry = FilesGridEntry,
  R extends FilesGridDefinitions = FilesGridDefinitions,
> extends Model<FilesGridLayoutOptions<T, R>> {
  readonly field = $derived.by(() => this.opts.field);
  readonly items = $derived.by(() => this.field?.items ?? []);
  readonly existing = $derived.by(() => this.field?.existing ?? []);

  private _selection = $state.raw<ArrayFieldItem<T, R>[]>([]);

  // Drops items no longer in the field, like removed new files
  readonly selection = $derived.by(() => {
    return this._selection.filter((item) => this.items.includes(item));
  });

  /** The selected item, when exactly one is. */
  readonly selected = $derived.by(() => {
    const selection = this.selection;
    if (selection.length === 1) {
      return selection[0];
    }
    return undefined;
  });

  readonly onSelect = (selection: ArrayFieldItem<T, R>[]) => {
    this._selection = selection;
  };

  readonly deleteSelected = () => {
    this.selection.forEach((item) => item.delete());
  };

  readonly restoreSelected = () => {
    this.selection.forEach((item) => item.restore());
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

  /** Sets the items' order, and each item's position to its index. */
  readonly onReorder = (items: ArrayFieldItem<T, R>[]) => {
    const field = this.field;
    if (!field) {
      return;
    }
    field.reorder(items);
    items.forEach((item, position) => {
      item.record.position.update(position);
    });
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

  /**
   * Uploads the files picked for added and changed items, and returns their changes with each file's id as `fileId`
   * in place of `file`, for a remote function to store; deleted items' changes as they are:
   *
   *   const { files, ...rest } = this.fields.serialized.dirty;
   *   await saveGallery({ ...rest, files: await this.layout.uploadFiles(files), id });
   */
  readonly uploadFiles = async <C extends FilesGridChange>(changes: C[] | undefined) => {
    if (!changes) {
      return;
    }
    return await Promise.all(
      changes.map(async (change): Promise<FilesGridUploadedChange<C>> => {
        if (change.state === 'deleted') {
          return change as FilesGridUploadedChange<C>;
        }
        const { file, ...rest } = change;
        if (file?.file) {
          return { ...rest, fileId: await upload(file.file) } as FilesGridUploadedChange<C>;
        }
        if (change.state === 'added') {
          throw new Error('An added file has no file to upload');
        }
        return rest as FilesGridUploadedChange<C>;
      }),
    );
  };
}
