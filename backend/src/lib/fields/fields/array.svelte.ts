import { isTruthy, nextObject, prevObject } from '#lib/utils/array.js';
import { getter } from '#lib/utils/options.svelte.js';
import { Factory, type FactoryCallback } from '../models/factory.svelte.ts';
import {
  FieldDefinition,
  type CreateFieldOptions,
  type FieldDefinitionOptions,
} from '../models/field-definition.svelte.ts';
import { Field } from '../models/field.svelte.ts';
import { Fields } from '../models/fields.svelte.ts';
import { Rejectable, rejectablesIn } from '../models/rejectable.svelte.ts';
import type { Data, SerializedDirtyArrayItem } from '../models/types.svelte.ts';

export class SerializedArrayFieldItem<T extends Entry, R extends Data> {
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

export type Entry = Data & { id?: string | undefined };

export type ArrayFieldItemOptions<T extends Entry = Entry, R extends Data = Data> = {
  isNew: boolean;
  data: T;
  factory: Factory<T, R>;
  delete: (item: ArrayFieldItem<T, R>) => void;
};

export class ArrayFieldItem<T extends Entry = Entry, R extends Data = Data> extends Rejectable<
  ArrayFieldItemOptions<T, R>
> {
  readonly data = $derived.by(() => this.opts.data);
  private readonly fields = $derived.by(() => {
    return new Fields({
      data: getter(() => this.data),
      factory: getter(() => this.opts.factory),
    });
  });
  readonly record = $derived(this.fields.record);
  readonly isNew = $derived.by(() => this.opts.isNew);
  private _isDeleted = $state(false);
  readonly isDeleted = $derived(this._isDeleted);
  readonly isDirty = $derived(this.fields.isDirty || this.isNew || this.isDeleted);

  readonly serialized = new SerializedArrayFieldItem(this);

  // Whether it's there: not what's in it, which its own fields are about
  protected readonly subject = $derived([this.isDeleted]);

  protected readonly rejectables: Rejectable[] = $derived.by(() => [this, ...this.fields.rejectables]);

  delete() {
    if (this.isNew) {
      this.opts.delete(this);
    } else {
      this._isDeleted = true;
    }
  }

  restore() {
    this._isDeleted = false;
  }

  rollback() {
    this.fields.rollback();
  }

  containsField(field: Field) {
    return this.fields.containsField(field);
  }
}

export class SerializedArrayField<T extends Entry = Entry, R extends Data = Data> {
  private readonly field: ArrayField<T, R>;

  constructor(field: ArrayField<T, R>) {
    this.field = field;
  }

  readonly all = $derived.by(() => this.field.items.map((item) => item.serialized.all));
  // `itemForChange` finds a change's item by its index in it
  readonly dirty = $derived.by(() => this.field.items.map((item) => item.serialized.dirty).filter(isTruthy));
}

export class ArrayField<T extends Entry = Entry, R extends Data = Data> extends Field<T[], ArrayFieldDefinition<T, R>> {
  private readonly factory = $derived(this.definition.factory);

  private _items = $derived(this.dataItems());
  readonly items = $derived(this._items);
  readonly serialized = new SerializedArrayField(this);
  readonly isDirty = $derived(!!this._items.find((item) => item.isDirty));
  readonly isRequired = false;
  readonly error = undefined;

  private item(data: T, isNew: boolean) {
    return new ArrayFieldItem<T, R>({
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

  clear() {
    this._items.forEach((item) => item.delete());
  }

  restore() {
    this._items.forEach((item) => item.restore());
  }

  rollback() {
    this._items = this.dataItems();
  }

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

  readonly existing = $derived(this.items.filter((item) => !item.isDeleted));

  // Its rows, in order: not what's in them, which their own fields are about
  protected readonly subject = $derived(this.existing);

  protected readonly fields: Field[] = $derived.by(() => {
    return [this, ...this.items.map((item) => item['fields']['all']).flat()];
  });

  protected readonly rejectables: Rejectable[] = $derived.by(() => [this, ...rejectablesIn(this.items)]);

  editor = undefined;
}

export type ArrayFieldDefinitionOptions<T extends Entry, R extends Data> = FieldDefinitionOptions & {
  cb: FactoryCallback<T, R>;
};

export class ArrayFieldDefinition<T extends Entry = Entry, R extends Data = Data> extends FieldDefinition<
  ArrayFieldDefinitionOptions<T, R>
> {
  readonly factory = $derived.by(() => {
    return new Factory({
      cb: getter(() => this.opts.cb),
      context: getter(() => this.context),
    });
  });

  field(opts: CreateFieldOptions): ArrayField<T, R> {
    return new ArrayField<T, R>({
      definition: this,
      ...opts,
    });
  }
}
