import { getter, Model } from '#lib/utils/options.svelte.js';
import type { Component } from 'svelte';
import type { ResourceData, ResourceEditorOptions } from './define';
import type { ResolvedPathname } from '$app/types';
import type { Action } from '#lib/utils/action.svelte.js';
import { withDataFields } from '#lib/fields/index.svelte.js';
import type { Factory, FactoryCallback } from '#lib/fields/models/factory.svelte.js';
import type { Fields } from '#lib/fields/models/fields.svelte.js';
import type { Data } from '#lib/fields/models/types.svelte.js';
import { asMutable } from '#lib/utils/utils.js';
import { routeFor } from './routes';

/** The props of a resource's edit component. */
export type ResourceEditorProps<E> = {
  /** The editor that is being rendered. */
  editor: E;
};

/**
 * A resource's editor, given to `defineResources` as its `edit.editor`. It edits `data`, as the resource's loader
 * returns it. Subclasses name the component that edits it, their `component`, which gets the editor back as its
 * `editor` prop, define its fields, and save and delete it:
 *
 *   export class MessagesEdit extends ResourceEditor<Message> {
 *     readonly component = Edit;
 *
 *     readonly fields = this.define(({ string }) => ({
 *       message: string('message'),
 *     }));
 *
 *     protected readonly save = async () => {
 *       await saveMessage({ ...this.fields.serialized.all, id: this.id });
 *     };
 *
 *     protected readonly destroy = async () => {
 *       await deleteMessage(this.data);
 *     };
 *   }
 */
export abstract class ResourceEditor<D extends ResourceData = ResourceData> extends Model<ResourceEditorOptions<D>> {
  protected readonly resource = $derived(this.opts.resource);
  readonly isNew = $derived(this.opts.isNew);
  protected readonly data = $derived<D>(this.opts.data);
  protected readonly id = $derived(this.data.id);
  protected readonly busy = $derived(this.opts.busy);

  // No exports and no bindable props: what Svelte types an edit component as
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  abstract readonly component: Component<ResourceEditorProps<this>, {}, ''>;

  /** Creates fields that edit `data`, keyed by name, for a subclass's `fields`. */
  protected define<R extends Data>(cb: FactoryCallback<D, R>): Fields<D, Factory<D, R>> {
    return withDataFields<D>({
      data: getter(() => this.data),
    }).define(cb);
  }

  readonly isDirty = $derived.by(() => this.fields.isDirty);
  readonly rollback = () => this.fields.rollback();

  /** The data's fields, created with `define`. */
  abstract readonly fields: Fields<D, Factory<D, Data>>;

  readonly isSaving = $state<boolean>(false);
  readonly isDestroyed = $state<boolean>(false);

  /**
   * Saves the fields' values (`this.fields.serialized`), typically with the app's own remote `command`, which
   * refreshes the queries it changes. Only called when every field is valid:
   *
   *   protected readonly save = async () => {
   *     await saveMessage({ ...this.fields.serialized.all, id: this.id });
   *   };
   */
  protected abstract readonly save: () => Promise<void>;

  /**
   * Deletes `data`, as loaded, typically with the app's own remote `command`, which refreshes the list it changes.
   * `undefined` if it can't be deleted:
   *
   *   protected readonly destroy = async () => {
   *     await deleteMessage(this.data);
   *   };
   */
  protected abstract readonly destroy: (() => Promise<void>) | undefined;

  readonly withBusy = $derived.by(() => {
    const save = async () => {
      if (this.isSaving) {
        return;
      }
      asMutable(this).isSaving = true;
      try {
        await this.busy.with(async () => {
          if (!this.fields.touch()) {
            return;
          }
          await this.save();
        });
      } finally {
        asMutable(this).isSaving = false;
      }
    };
    let destroy;
    const _destroy = this.destroy;
    if (_destroy) {
      destroy = () => {
        return this.busy.with(async () => {
          await _destroy();
          asMutable(this).isDestroyed = true;
        });
      };
    }
    return {
      save,
      destroy,
    };
  });

  /**
   * Its screen's header; the resource's label or the item's `id` if left out. Typically from `data`, as saved:
   *
   *   readonly title = $derived(this.data.message);
   */
  readonly title?: string;

  readonly frontend?: Action<ResolvedPathname | undefined>;

  readonly admin = $derived.by(() => {
    return routeFor(this.resource);
  });
}
