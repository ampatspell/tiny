import type { OptionsInput } from '#lib/utils/options.js';
import { OptionsModel } from '../utils/models.ts';
import { files, type LocalFile, type UniversalFile } from '../files.svelte.ts';
import type { ArrayField, ArrayFieldItem, Entry } from '../fields/fields/array.svelte.ts';
import { Field } from '../fields/models/field.svelte.ts';
import type { Fields } from '../fields/models/fields.svelte.ts';
import type { Data, InferFields } from '../fields/models/types.svelte.ts';
import type { SerializedFileField } from '../fields/fields/file.svelte.ts';
import type { NumberFieldDefinition } from '../fields/fields/number.svelte.ts';
import { isTruthy } from '../utils/array.ts';
import { images, type Any } from '../utils/utils.ts';

/** A file in the grid: a row of the editor's array field. */
export type FilesGridEntry = Entry & {
  /** The file's name, without its extension. */
  name: string;
  /** Where it is in the grid, from 0. */
  position: number;
  /** The file itself, uploaded or just picked. */
  file: UniversalFile | undefined;
};

/** An item's field definitions: `position` is set from the item's index when the grid is reordered. */
export type FilesGridDefinitions = Data & {
  position: NumberFieldDefinition;
};

/** What `FilesGrid`'s `selected` snippet is given, to render the selected file's fields. */
export type FilesGridSelected<T extends FilesGridEntry, R extends FilesGridDefinitions> = {
  /** The file's row in the array field. */
  item: ArrayFieldItem<T, R>;
  /** The row's fields, each by its key: `record.name`. */
  record: InferFields<R>;
};

/** What `FilesGrid`'s `item` snippet is given, to render a file in the grid. */
export type FilesGridItem<T extends FilesGridEntry, R extends FilesGridDefinitions> = FilesGridSelected<T, R> & {
  /** Whether it's selected. */
  isSelected: boolean;
  /** Whether it's deleted once saved. */
  isDeleted: boolean;
  /** Whether it shows an error: it couldn't be saved, or one of its fields isn't valid. */
  hasError: boolean;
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

/** What a `FilesGridLayout` is made from. */
export type FilesGridLayoutOptions<T extends FilesGridEntry, R extends FilesGridDefinitions> = {
  /** The editor's array field that has the files. */
  field: ArrayField<T, R>;
};

/**
 * A grid of files, edited as an array field: it adds, orders, selects and deletes them, and uploads the new ones on
 * save.
 */
export class FilesGridLayout<
  T extends FilesGridEntry = FilesGridEntry,
  R extends FilesGridDefinitions = FilesGridDefinitions,
> extends OptionsModel<FilesGridLayoutOptions<T, R>> {
  /** The array field that has the files. */
  readonly field = $derived.by(() => this.opts.field);
  /** The files, deleted ones included until saved. */
  readonly items = $derived.by(() => this.field.items);
  /** The files that aren't deleted. */
  readonly existing = $derived.by(() => this.field.existing);

  private _selection = $state.raw<ArrayFieldItem<T, R>[]>([]);

  // Saving and discarding make the field's items again: those selected are found by `id`. Drops the ones no longer there,
  // like removed new files
  readonly selection = $derived.by(() => {
    return this._selection.map((item) => this.current(item)).filter(isTruthy);
  });

  /** The selected item, when exactly one is. */
  readonly selected = $derived.by(() => {
    const selection = this.selection;
    if (selection.length === 1) {
      return selection[0];
    }
    return undefined;
  });

  private current(selected: ArrayFieldItem<T, R>) {
    const { items } = this;
    if (items.includes(selected)) {
      return selected;
    }
    const { id } = selected.data;
    if (id) {
      return items.find((item) => item.data.id === id);
    }
  }

  /** Selects these files. */
  readonly onSelect = (selection: ArrayFieldItem<T, R>[]) => {
    this._selection = selection;
  };

  /** Selects all the files. */
  readonly selectAll = () => {
    this.onSelect(this.items);
  };

  /** Clears the selection. */
  readonly deselect = () => {
    this.onSelect([]);
  };

  /**
   * Shows why saving `fields`, the form's, failed, where the selected file's fields, or without one the form's own, are
   * all that's shown. Unless those have an error, selects the first file that has one, or none if it's the form's own
   * that do, or the one about all of the files. Returns whether there was one to show: not for one about the form as a
   * whole.
   */
  readonly showError = (fields: Fields<Any, Any>) => {
    const isOwn = Object.values(fields.record).some((field) => {
      if (field === this.field) {
        return !!this.field.touched.error;
      }
      return field instanceof Field && field.hasError;
    });
    const item = this.items.find((item) => item.hasError);
    if (!isOwn && !item) {
      return false;
    }
    const isShown = this.selection.length ? this.selected?.hasError : isOwn;
    if (!isShown) {
      this.onSelect(item ? [item] : []);
    }
    return true;
  };

  /** Deletes the selected files, once saved. */
  readonly deleteSelected = () => {
    this.selection.forEach((item) => item.delete());
  };

  /** Takes back deleting the selected files. */
  readonly restoreSelected = () => {
    this.selection.forEach((item) => item.restore());
  };

  /** Adds picked files at the end. */
  readonly onFiles = (added: LocalFile[]) => {
    const { field } = this;
    let position = field.items.length;
    for (const file of added) {
      field.add({ name: file.basename, position: position++, file } as T);
    }
  };

  /** Sets the items' order, and each item's position to its index. */
  readonly onReorder = (items: ArrayFieldItem<T, R>[]) => {
    const { field } = this;
    field.reorder(items);
    items.forEach((item, position) => {
      item.record.position.update(position);
    });
  };

  /** Asks for images, and adds those that are picked. */
  readonly onAdd = $derived.by(() => {
    return async () => {
      const picked = await files.pick.files({ accept: images });
      if (picked.status === 'picked') {
        this.onFiles(picked.models);
      }
    };
  });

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

/**
 * Creates a `FilesGridLayout`, as a field of the editor's class:
 *
 *   readonly layout = createFilesGridLayout({
 *     field: getter(() => this.fields.record.files),
 *   });
 */
export const createFilesGridLayout = <T extends FilesGridEntry, R extends FilesGridDefinitions>(
  opts: OptionsInput<FilesGridLayoutOptions<T, R>>,
) => {
  return new FilesGridLayout(opts);
};
