import { getter, Model } from '#lib/utils/options.svelte.js';
import { tick, type Component } from 'svelte';
import type { ResourceData, ResourceEditorData, ResourceEditorOptions } from './define';
import type { ResolvedPathname } from '$app/types';
import { useAction, type Action } from '#lib/utils/action.svelte.js';
import { withDataFields } from '#lib/fields/index.svelte.js';
import type { Factory, FactoryCallback } from '#lib/fields/models/factory.svelte.js';
import type { Fields } from '#lib/fields/models/fields.svelte.js';
import type { Data } from '#lib/fields/models/types.svelte.js';
import { asMutable } from '#lib/utils/utils.js';
import { routeFor } from './routes';
import { useBroadcastChannel } from '#lib/broadcast.svelte.js';

/** The props of a resource's edit component. */
export type ResourceEditorProps<E> = {
  /** The editor that is being rendered. */
  editor: E;
};

/**
 * A resource's editor, given to `defineResources` as its `edit.editor`. It edits `data`, as the resource's loader
 * returns it, or a new item's `defaults`. Subclasses name the component that edits it, their `component`, which gets
 * the editor back as its `editor` prop, define its fields, and create, save and delete it:
 *
 *   export class MessagesEdit extends ResourceEditor<Message> {
 *     readonly component = Edit;
 *
 *     readonly fields = this.define(({ string }) => ({
 *       message: string('message'),
 *     }));
 *
 *     protected readonly create = async () => {
 *       return await createMessage(this.fields.serialized.all);
 *     };
 *
 *     protected readonly save = async (id: string) => {
 *       await saveMessage({ ...this.fields.serialized.all, id });
 *     };
 *
 *     protected readonly destroy = async (id: string) => {
 *       await deleteMessage({ id });
 *     };
 *   }
 *
 * Its fields edit `data` as it is, or `V`, what its `transform` returns from it.
 */
export abstract class ResourceEditor<
  D extends ResourceData = ResourceData,
  V extends Data = ResourceEditorData<D>,
> extends Model<ResourceEditorOptions<D>> {
  readonly resource = $derived(this.opts.resource);
  protected readonly data = $derived<ResourceEditorData<D>>(this.opts.data);

  /**
   * Turns `data` into what the fields edit, when they don't edit it as it is; given with `V`. Such as the stored
   * files a loader returns, as the `UniversalFile`s that file fields edit:
   *
   *   protected readonly transform = (data: ResourceEditorData<Gallery>) => {
   *     return { ...data, cover: files.asUniversal(data.cover) };
   *   };
   */
  protected readonly transform?: (data: ResourceEditorData<D>) => V;

  /** What the fields edit: `data`, through `transform` if there is one. */
  protected readonly values = $derived.by<V>(() => {
    const { data, transform } = this;
    if (transform) {
      return transform(data);
    }
    // Without a `transform`, `V` is its default: `data`'s own type
    return data as unknown as V;
  });
  /** `undefined` until a new item is created. */
  readonly id = $derived(this.data.id);
  /** Whether it edits a new item's `defaults`, yet to be created. */
  readonly isNew = $derived(this.id === undefined);
  protected readonly busy = $derived(this.opts.busy);

  // No exports and no bindable props: what Svelte types an edit component as
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  abstract readonly component: Component<ResourceEditorProps<this>, {}, ''>;

  /**
   * More buttons for its screen's header, in order before Save, each given the editor as `component` is. Left out, it
   * has only the resource's own:
   *
   *   readonly accessories = [Preview, SendTest];
   */
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  declare readonly accessories?: Component<ResourceEditorProps<this>, {}, ''>[];

  /** Creates fields that edit `values`, keyed by name, for a subclass's `fields`. */
  protected define<R extends Data>(cb: FactoryCallback<V, R>): Fields<V, Factory<V, R>> {
    return withDataFields<V>({
      data: getter(() => this.values),
    }).define(cb);
  }

  readonly isDirty = $derived.by(() => this.fields.isDirty);
  readonly rollback = () => this.fields.rollback();

  /** The data's fields, created with `define`. */
  abstract readonly fields: Fields<V, Factory<V, Data>>;

  readonly isSaving = $state<boolean>(false);
  readonly isDestroyed = $state<boolean>(false);

  /**
   * Creates a new item from the fields' values (`this.fields.serialized.all`), typically with the app's own remote
   * `command`, which makes its id (`createId()` from `@ampatspell/tiny/server`) and refreshes the list, and returns its
   * id. Only called when every field is valid. `undefined` if items can't be created, as a single resource's:
   *
   *   protected readonly create = async () => {
   *     return await createMessage(this.fields.serialized.all);
   *   };
   */
  protected abstract readonly create: (() => Promise<string>) | undefined;

  /**
   * Adds a new item at once from the "Add new" button, without the floater: its `action` returns the new item's id,
   * whose screen opens next, or `undefined` if it added none. The button follows its `isDisabled` and `isHidden`. Its
   * fields hold the resource's `defaults`, and aren't validated. Left out, the floater edits the new item first, and
   * `create` creates it:
   *
   *   protected readonly add = useAction({
   *     action: async () => {
   *       return await createMessage({ message: '' });
   *     },
   *   });
   */
  declare protected readonly add?: Action<() => Promise<string | undefined>>;

  /**
   * Saves the fields' values (`this.fields.serialized`) to the item `id`, typically with the app's own remote
   * `command`, which refreshes the queries it changes. Only called when every field is valid:
   *
   *   protected readonly save = async (id: string) => {
   *     await saveMessage({ ...this.fields.serialized.all, id });
   *   };
   */
  protected abstract readonly save: (id: string) => Promise<void>;

  /**
   * Deletes the item `id`, typically with the app's own remote `command`, which refreshes the list it changes.
   * `undefined` if it can't be deleted:
   *
   *   protected readonly destroy = async (id: string) => {
   *     await deleteMessage({ id });
   *   };
   */
  protected abstract readonly destroy: ((id: string) => Promise<void>) | undefined;

  /**
   * Runs `cb` busy, once at a time, if every field is valid: `undefined` if it didn't. Tells the app's other tabs
   * once it has run.
   */
  private readonly saving = async <T>(cb: () => Promise<T>): Promise<T | undefined> => {
    if (this.isSaving) {
      return;
    }
    asMutable(this).isSaving = true;
    await tick();
    try {
      return await this.busy.with(async () => {
        if (!this.fields.touch()) {
          return;
        }
        const result = await cb();
        useBroadcastChannel().notifyDidSave();
        return result;
      });
    } finally {
      asMutable(this).isSaving = false;
    }
  };

  /** Its `add`, `create`, `save` and `destroy`, busy; each `undefined` where it doesn't apply. */
  readonly withBusy = $derived.by(() => {
    const { id } = this;

    let add;
    const _add = this.add;
    if (id === undefined && _add) {
      // The new item's id, if it added one; not through `saving`, as its fields are only the defaults
      const action = () => {
        return this.busy.with(async () => {
          const added = await _add.action();
          if (added) {
            useBroadcastChannel().notifyDidSave();
          }
          return added;
        });
      };
      add = useAction({
        isDisabled: getter(() => _add.isDisabled),
        isHidden: getter(() => _add.isHidden),
        action,
      });
    }

    let create;
    const _create = this.create;
    if (id === undefined && _create) {
      // The new item's id
      create = () => {
        return this.saving(_create);
      };
    }

    let save;
    let destroy;
    if (id !== undefined) {
      save = async () => {
        await this.saving(() => this.save(id));
      };
      const _destroy = this.destroy;
      if (_destroy) {
        destroy = () => {
          return this.busy.with(async () => {
            await _destroy(id);
            asMutable(this).isDestroyed = true;
            useBroadcastChannel().notifyDidSave();
          });
        };
      }
    }

    return {
      add,
      create,
      save,
      destroy,
    };
  });

  /**
   * Its screen's header. Typically from `data`, as saved:
   *
   *   readonly title = $derived(this.data.message);
   */
  abstract readonly title: string;

  /** Its public page, if it has one. Left out, the preview shows its resource's. */
  declare readonly frontend?: Action<ResolvedPathname | undefined>;

  readonly backend = $derived.by(() => {
    return routeFor(this.resource);
  });
}
