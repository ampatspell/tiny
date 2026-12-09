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
import { resolveAdmin } from '#lib/paths.js';

/** The props of a resourcy's edit component. */
export type ResourceEditorProps<E> = {
  /** The editor that is being rendered. */
  editor: E;
};

/**
 * A resourcy's editor, given to `defineResources` as its `edit.component`. It edits `data`, as the resource's loader
 * returns it. Subclasses name the component that edits it, their `editor`, which gets the editor back as its
 * `editor` prop, and define its fields:
 *
 *   export class MessagesEdit extends ResourceEditor<Message> {
 *     readonly editor = Edit;
 *
 *     readonly fields = this.define(({ string }) => ({
 *       message: string('message'),
 *     }));
 *   }
 */
export abstract class ResourceEditor<D extends ResourceData = ResourceData> extends Model<ResourceEditorOptions<D>> {
  protected readonly resource = $derived(this.opts.resource);
  readonly isNew = $derived(this.opts.isNew);
  protected readonly data = $derived<D>(this.opts.data);
  private readonly query = $derived(this.opts.query);
  protected readonly busy = $derived(this.opts.busy);

  // No exports and no bindable props: what Svelte types an edit component as
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  abstract readonly editor: Component<ResourceEditorProps<this>, {}, ''>;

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

  /** What `save` sends to the resource's `edit.save`: `data` with the fields' values over it. */
  protected readonly serialized = $derived.by(() => ({ ...this.data, ...this.fields.serialized.all }) as D);

  readonly isSaving = $state<boolean>(false);
  readonly isDestroyed = $state<boolean>(false);

  /**
   * Sends `serialized` to the resource's `edit.save`, asking for its queries to be refreshed with it; not if a field
   * is not valid.
   */
  protected readonly save = async () => {
    if (!this.fields.touch()) {
      return;
    }
    const { resource, query } = this;
    // These very instances: a query function would ask for every instance of it the client has
    const updates = resource.kind === 'list' ? [query, resource.list.load()] : [query];
    await resource.edit.save(this.serialized).updates(...updates);
  };

  /**
   * Sends `data`, as loaded, to a list resource's `edit.delete`, asking for its list's query to be refreshed with it;
   * none if it has no `edit.delete`.
   */
  protected readonly destroy = $derived.by(() => {
    const { resource } = this;
    if (resource.kind === 'list' && resource.edit.delete) {
      const command = resource.edit.delete;
      // Not the item's own query: it would load the item it deleted
      return async () => await command(this.data).updates(resource.list.load());
    }
  });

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
    return resolveAdmin('/(nav)/[resource]', { resource: this.resource.name });
  });
}
