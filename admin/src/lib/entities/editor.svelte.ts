import { getter, Model } from '#lib/utils/options.svelte.js';
import type { Component } from 'svelte';
import type { EntityEditorOptions, EntityRow, EntityTable } from './define';
import type { ResolvedPathname } from '$app/types';
import type { Action } from '#lib/utils/action.svelte.js';
import { withDataFields } from '#lib/fields/index.svelte.js';
import type { Factory, FactoryCallback } from '#lib/fields/models/factory.svelte.js';
import type { Fields } from '#lib/fields/models/fields.svelte.js';
import type { Data } from '#lib/fields/models/types.svelte.js';
import { asMutable } from '#lib/utils/utils.js';
import { resolveAdmin } from '#lib/paths.js';

/** The props of an entity's edit component. */
export type EntityEditorProps<E> = {
  /** The editor that is being rendered. */
  editor: E;
};

/**
 * An entity's editor, given to `defineEntities` as its `editor`. Subclasses name the component that edits a row,
 * which gets the editor back as `editor`, and define the row's fields:
 *
 *   export class MessagesEdit extends EntityEditor<'messages'> {
 *     readonly component = Edit;
 *
 *     readonly fields = this.define(({ string }) => ({
 *       message: string('message'),
 *     }));
 *   }
 */
export abstract class EntityEditor<T extends EntityTable = EntityTable> extends Model<EntityEditorOptions<T>> {
  protected readonly entity = $derived(this.opts.entity);
  readonly isNew = $derived(this.opts.isNew);
  protected readonly data = $derived<EntityRow<T>>(this.opts.data);
  protected readonly busy = $derived(this.opts.busy);

  // No exports and no bindable props: what Svelte types an edit component as
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  abstract readonly component: Component<EntityEditorProps<this>, {}, ''>;

  /** Creates fields that edit `data`, keyed by name, for a subclass's `fields`. */
  protected define<R extends Data>(
    cb: FactoryCallback<EntityRow<T>, R>,
  ): Fields<EntityRow<T>, Factory<EntityRow<T>, R>> {
    return withDataFields<EntityRow<T>>({
      data: getter(() => this.data),
    }).define(cb);
  }

  readonly isDirty = $derived.by(() => this.fields.isDirty);
  readonly rollback = () => this.fields.rollback();

  /** The row's fields, created with `define`. */
  abstract readonly fields: Fields<EntityRow<T>, Factory<EntityRow<T>, Data>>;

  readonly isSaving = $state<boolean>(false);
  readonly isDestroyed = $state<boolean>(false);
  protected abstract readonly save: () => Promise<unknown>;
  protected readonly destroy?: () => Promise<unknown>;

  readonly withBusy = $derived.by(() => {
    const save = async () => {
      if (this.isSaving) {
        return;
      }
      asMutable(this).isSaving = true;
      try {
        await this.busy.with(async () => {
          await this.save();
        });
      } finally {
        asMutable(this).isSaving = false;
      }
    };
    let destroy;
    if (this.destroy) {
      destroy = () => {
        return this.busy.with(async () => {
          await this.destroy?.();
          asMutable(this).isDestroyed = true;
        });
      };
    }
    return {
      save,
      destroy,
    };
  });

  readonly frontend?: Action<ResolvedPathname | undefined>;

  readonly admin = $derived.by(() => {
    return resolveAdmin('/(nav)/[entity]', { entity: this.entity.table });
  });
}
