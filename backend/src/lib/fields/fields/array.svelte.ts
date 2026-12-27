import { isTruthy, nextObject, prevObject } from '#lib/utils/array.js';
import { getter, type OptionsInput } from '#lib/utils/options.js';
import { createFactory, type Factory, type FactoryCallback } from '../models/factory.svelte.ts';
import {
  FieldDefinition,
  type CreateFieldOptions,
  type FieldDefinitionOptions,
} from '../models/field-definition.svelte.ts';
import { Field, type FieldOptions } from '../models/field.svelte.ts';
import { createFieldsFromFactory } from '../models/fields.svelte.ts';
import { Rejectable, rejectablesIn } from '../models/rejectable.svelte.ts';
import type { Data, SerializedDirtyArrayItem } from '../models/types.svelte.ts';

class SerializedArrayFieldItem<T extends Entry, R extends Data> {
  private readonly item: ArrayFieldItem<T, R>;

  constructor(item: ArrayFieldItem<T, R>) {
    this.item = item;
  }

  readonly all = $derived.by(() => this.item['fields'].serialized.all);

  readonly dirty = $derived.by<SerializedDirtyArrayItem<R> | undefined>(() => {
    const item = this.item;
    if (item.isDeleted) {
      const id = item.data.id;
      if (!id) {
        throw new Error('id property is required for deleted items');
      }
      return {
        state: 'deleted',
        id,
      };
    } else if (item.isNew) {
      const all = item['fields'].serialized.all;
      return {
        state: 'added',
        ...all,
      };
    } else {
      const id = item.data.id;
      if (!id) {
        throw new Error('id property is required for updated items');
      }
      const dirty = item['fields'].serialized.dirty;
      if (dirty) {
        return {
          state: 'updated',
          id,
          ...dirty,
        };
      }
    }
  });
}

const createSerializedArrayFieldItem = <T extends Entry, R extends Data>(item: ArrayFieldItem<T, R>) => {
  return new SerializedArrayFieldItem(item);
};

export type Entry = Data & { id?: string | undefined };

type ArrayFieldItemOptions<T extends Entry = Entry, R extends Data = Data> = {
  isNew: boolean;
  data: T;
  factory: Factory<T, R>;
  delete: (item: ArrayFieldItem<T, R>) => void;
};

/** An array field's item, such as a gallery's photo, with fields of its own. `T` is its data, `R` its definitions. */
export class ArrayFieldItem<T extends Entry = Entry, R extends Data = Data> extends Rejectable<
  ArrayFieldItemOptions<T, R>
> {
  /** Its data, as it was given: without the edits. */
  readonly data = $derived.by(() => this.opts.data);
  private readonly fields = $derived.by(() => {
    return createFieldsFromFactory({
      data: getter(() => this.data),
      factory: getter(() => this.opts.factory),
    });
  });
  /** Its fields, each by its key: `item.record.caption`. */
  readonly record = $derived(this.fields.record);
  /** Whether it was added, and isn't saved yet. */
  readonly isNew = $derived.by(() => this.opts.isNew);
  private _isDeleted = $state(false);
  /** Whether it's deleted once saved. */
  readonly isDeleted = $derived(this._isDeleted);
  /** Whether there's anything to save: it's new, deleted, or one of its fields was changed. */
  readonly isDirty = $derived(this.fields.isDirty || this.isNew || this.isDeleted);
  /** Whether all of its fields are valid. */
  readonly isValid = $derived(this.fields.isValid);
  /** Whether it shows an error: its own `rejection`, or, unless it's deleted, one of its fields'. */
  readonly hasError = $derived(!!this.rejection || (!this.isDeleted && this.fields.hasError));

  /** What to save: `all` of its values, or, as `dirty`, what changed about it. */
  readonly serialized = createSerializedArrayFieldItem(this);

  // Whether it's there: not what's in it, which its own fields are about
  protected readonly subject = $derived([this.isDeleted]);

  protected readonly rejectables: Rejectable[] = $derived.by(() => [this, ...this.fields.rejectables]);

  /** Deletes it once saved; one that's new, at once. */
  delete() {
    if (this.isNew) {
      this.opts.delete(this);
    } else {
      this._isDeleted = true;
    }
  }

  /** Undoes `delete`. */
  restore() {
    this._isDeleted = false;
  }

  /** Discards the edits of its fields. */
  rollback() {
    this.fields.rollback();
  }

  /** Whether `field` is one of its own. */
  containsField(field: Field) {
    return this.fields.containsField(field);
  }
}

const createArrayFieldItem = <T extends Entry, R extends Data>(opts: OptionsInput<ArrayFieldItemOptions<T, R>>) => {
  return new ArrayFieldItem(opts);
};

class SerializedArrayField<T extends Entry = Entry, R extends Data = Data> {
  private readonly field: ArrayField<T, R>;

  constructor(field: ArrayField<T, R>) {
    this.field = field;
  }

  readonly all = $derived.by(() => this.field.items.map((item) => item.serialized.all));
  // `itemForChange` finds a change's item by its index in it
  readonly dirty = $derived.by(() => this.field.items.map((item) => item.serialized.dirty).filter(isTruthy));
}

const createSerializedArrayField = <T extends Entry, R extends Data>(field: ArrayField<T, R>) => {
  return new SerializedArrayField(field);
};

/** A field that is a list of items, each with fields of its own. `T` is an item's data, `R` its definitions. */
export class ArrayField<T extends Entry = Entry, R extends Data = Data> extends Field<T[], ArrayFieldDefinition<T, R>> {
  private readonly factory = $derived(this.definition.factory);

  private _items = $derived(this.dataItems());
  /** Its items in order, the deleted ones included. */
  readonly items = $derived(this._items);
  /** What to save: `all` of its items' values, or, as `dirty`, what changed about them. */
  readonly serialized = createSerializedArrayField(this);
  /** Whether any of its items has something to save. */
  readonly isDirty = $derived(!!this._items.find((item) => item.isDirty));
  readonly isRequired = false;
  readonly error = undefined;

  private item(data: T, isNew: boolean) {
    return createArrayFieldItem<T, R>({
      isNew,
      data,
      factory: getter(() => this.factory),
      delete: (item) => this.deleteItem(item),
    });
  }

  private dataItems() {
    return this.data.map((data) => this.item(data, false));
  }

  private deleteItem(item: ArrayFieldItem) {
    this._items = this._items.filter((curr) => curr !== item);
  }

  /** Adds an item with `data` at the end. */
  add(data: T) {
    this._items = [...this._items, this.item(data, true)];
  }

  /** Sets the order of the field's items: `items` are all of them, in their new order. */
  reorder(items: ArrayFieldItem<T, R>[]) {
    const current = this._items;
    if (items.length !== current.length || !items.every((item) => current.includes(item))) {
      throw new Error('Reordered items must be the same as the field items');
    }
    this._items = items;
  }

  /** Deletes all of its items, as their `delete` does. */
  clear() {
    this._items.forEach((item) => item.delete());
  }

  /** Undoes the deletion of all of its items. */
  restore() {
    this._items.forEach((item) => item.restore());
  }

  /** Discards the edits, and the items added and deleted. */
  rollback() {
    this._items = this.dataItems();
  }

  /** The item before `item`, itself if it's the first, or with `wrap` the last. Without `item`, the first. */
  prev(item: ArrayFieldItem<T, R> | undefined, wrap = false) {
    if (!item) {
      return this.items[0];
    }
    const next = prevObject(this.items, item, wrap);
    if (wrap || next) {
      return next;
    }
    return item;
  }

  /** The item after `item`, itself if it's the last, or with `wrap` the first. Without `item`, the first. */
  next(item: ArrayFieldItem<T, R> | undefined, wrap = false) {
    if (!item) {
      return this.items[0];
    }
    const prev = nextObject(this.items, item, wrap);
    if (wrap || prev) {
      return prev;
    }
    return item;
  }

  /** The item that has `field`. */
  itemForField(field: Field) {
    return this.items.find((item) => item.containsField(field));
  }

  private changed() {
    return this.items.filter((item) => item.serialized.dirty);
  }

  // The items whose changes are being saved: what's typed meanwhile can change others
  private held: ArrayFieldItem<T, R>[] | undefined;

  protected hold() {
    this.held = this.changed();
    return () => {
      this.held = undefined;
    };
  }

  /**
   * The item that the change at `index` in `serialized.dirty` is of, such as the `index` of an error that
   * `handleArrayChanges` was thrown. `undefined` without an index, or with one that has no change. While they're being
   * saved, in those sent.
   */
  itemForChange(index: number | undefined) {
    if (index === undefined) {
      return undefined;
    }
    return (this.held ?? this.changed())[index];
  }

  /** Its items, without the deleted ones. */
  readonly existing = $derived(this.items.filter((item) => !item.isDeleted));
  /** Whether all of its items are valid, but for the deleted ones: nothing of what's in those is saved. */
  readonly isValid = $derived(this.existing.every((item) => item.isValid));
  /** Whether it, or any of its items, shows an error. */
  readonly hasError = $derived(!!this.touched.error || this.items.some((item) => item.hasError));

  // Its rows, in order: not what's in them, which their own fields are about
  protected readonly subject = $derived(this.existing);

  protected readonly fields: Field[] = $derived.by(() => {
    return [this, ...this.items.map((item) => item['fields']['all']).flat()];
  });

  protected readonly rejectables: Rejectable[] = $derived.by(() => [this, ...rejectablesIn(this.items)]);

  editor = undefined;
}

const createArrayField = <T extends Entry, R extends Data>(
  opts: OptionsInput<FieldOptions<ArrayFieldDefinition<T, R>>>,
) => {
  return new ArrayField(opts);
};

export type ArrayFieldDefinitionOptions<T extends Entry, R extends Data> = FieldDefinitionOptions & {
  cb: FactoryCallback<T, R>;
};

export class ArrayFieldDefinition<T extends Entry = Entry, R extends Data = Data> extends FieldDefinition<
  ArrayFieldDefinitionOptions<T, R>
> {
  readonly factory = $derived.by(() => {
    return createFactory({
      cb: getter(() => this.opts.cb),
      context: getter(() => this.context),
    });
  });

  field(opts: CreateFieldOptions): ArrayField<T, R> {
    return createArrayField<T, R>({
      definition: this,
      ...opts,
    });
  }
}

export const createArrayFieldDefinition = <T extends Entry, R extends Data>(
  opts: OptionsInput<ArrayFieldDefinitionOptions<T, R>>,
) => {
  return new ArrayFieldDefinition(opts);
};
