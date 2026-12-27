import { OptionsModel } from '#lib/utils/models.js';
import { getter, type OptionsInput } from '#lib/utils/options.js';
import { tick, type Component } from 'svelte';
import type { ResourceData, ResourceEditorOptions } from './define';
import type { ResolvedPathname } from '$app/types';
import type { Action } from '#lib/utils/action.svelte.js';
import { createFields } from '#lib/fields/index.svelte.js';
import type { KnownErrors, ToRejections } from '#lib/fields/models/errors.js';
import type { FactoryCallback } from '#lib/fields/models/factory.svelte.js';
import type { Fields } from '#lib/fields/models/fields.svelte.js';
import type { Data } from '#lib/fields/models/types.svelte.js';
import { asMutable, type Any } from '#lib/utils/utils.js';
import { routeFor } from './routes';
import { notifyDidSave } from '#lib/events/events.svelte.js';
import { ErrorCode, isErrorCode } from '#lib/errors.js';
import { refreshAll } from '$app/navigation';

export type { ArrayField, ArrayFieldItem } from '#lib/fields/fields/array.svelte.js';
export type { Fields };

/** The props of an editor's `page`, `add` and `accessories`. */
export type ResourceEditorProps<E> = {
  /** The editor that is being rendered. */
  editor: E;
};

/**
 * A resource's editor, given to `defineResources` as its `edit.model`. It edits `data`, as the resource's loader
 * returns it, or a new item's `defaults`. Subclasses name the component that edits it, their `page`, which gets
 * the editor back as its `editor` prop, define its fields, and create, save and delete it:
 *
 *   export class MessagesEditor extends ResourceEditor<Message> {
 *     readonly page = Page;
 *
 *     readonly fields = this.define(({ string }) => ({
 *       message: string('message'),
 *     }));
 *
 *     protected readonly create = async (id: string) => {
 *       await createMessage({ ...this.fields.serialized.all, id });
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
export abstract class ResourceEditor<D extends ResourceData = ResourceData, V extends Data = D> extends OptionsModel<
  ResourceEditorOptions<D>
> {
  readonly resource = $derived(this.opts.resource);
  protected readonly data = $derived<D>(this.opts.data);

  /**
   * Turns `data` into what the fields edit, when they don't edit it as it is; given with `V`. Such as the stored
   * files a loader returns, as the `UniversalFile`s that file fields edit:
   *
   *   protected readonly transform = (data: Gallery) => {
   *     return { ...data, cover: files.asUniversal(data.cover) };
   *   };
   */
  protected readonly transform?: (data: D) => V;

  /** What the fields edit: `data`, through `transform` if there is one. */
  protected readonly values = $derived.by<V>(() => {
    const { data, transform } = this;
    if (transform) {
      return transform(data);
    }
    // Without a `transform`, `V` is its default: `data`'s own type
    return data as unknown as V;
  });
  /** The item's id; a new one has it before it's created. */
  readonly id = $derived(this.data.id);
  /** Whether it edits a new item's `defaults`, yet to be created. */
  readonly isNew = $derived(this.opts.isNew);
  protected readonly busy = $derived(this.opts.busy);

  /**
   * Runs while the editor is on its screen or in the "Add new" floater, in an `$effect`: again when what it reads
   * changes, and what it returns, if anything, cleans up before it runs again and once the editor is gone:
   *
   *   protected readonly effect = () => {
   *     console.log('Editing', this.title);
   *   };
   */
  declare protected readonly effect?: () => void | (() => void);

  constructor(opts: OptionsInput<ResourceEditorOptions<D>>) {
    super(opts);
    $effect(() => {
      return this.effect?.();
    });
  }

  /** Edits the item on its screen, and a new one in "Add new", unless there's an `add`. */
  // No exports and no bindable props: what Svelte types a page as
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  abstract readonly page: Component<ResourceEditorProps<this>, {}, ''>;

  /**
   * The fields of a new item in "Add new", in place of `page`, given the editor as it is: such as only those that
   * are needed to add it. "Add new" is the form they're in, so it's only the `Fields`, one below another. Those it
   * leaves out keep the list's `defaults`, which have to be valid, as "Add" checks them too:
   *
   *   readonly page = Page;
   *   readonly add = Add;
   */
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  declare readonly add?: Component<ResourceEditorProps<this>, {}, ''>;

  /**
   * More buttons for its screen's header, in order before Save, each given the editor as `page` is, and made with
   * `header/button.svelte`. Left out, it has only the resource's own:
   *
   *   readonly accessories = [Preview, SendTest];
   */
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  declare readonly accessories?: Component<ResourceEditorProps<this>, {}, ''>[];

  /** Creates fields that edit `values`, keyed by name, for a subclass's `fields`. */
  protected define<R extends Data>(cb: FactoryCallback<V, R>): Fields<V, R> {
    return createFields({ data: getter(() => this.values) }, cb);
  }

  readonly isDirty = $derived.by(() => {
    if (!this.isDestroyed) {
      return this.fields.isDirty;
    }
    return false;
  });

  readonly rollback = () => this.fields.rollback();

  /** The data's fields, created with `define`. */
  abstract readonly fields: Fields<V, Data>;

  readonly isSaving = $state<boolean>(false);
  readonly isDestroyed = $state<boolean>(false);

  /**
   * Creates the new item `id` from the fields' values (`this.fields.serialized.all`), typically with the app's own
   * remote `command`, which stores it with that id and refreshes the list. Only called when every field is valid, and
   * again with the same id if it failed. `undefined` if items can't be created, as a single resource's:
   *
   *   protected readonly create = async (id: string) => {
   *     await createMessage({ ...this.fields.serialized.all, id });
   *   };
   */
  protected abstract readonly create: ((id: string) => Promise<void>) | undefined;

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
   * Says which field an error that `create` and `save` are known to fail with is about, for `withKnownErrors`, as
   * `withErrors`' `onError` does. One it returns nothing for shows in the page's header, or in "Add new", above the
   * fields. Its type, `KnownErrors` of the editor itself, is what checks and completes the fields' keys:
   *
   *   protected readonly knownErrors: KnownErrors<UserEditor> = (error) => {
   *     if (isErrorCode(error, ErrorCode.emailTaken)) {
   *       return { field: 'email' };
   *     }
   *   };
   */
  // A subclass's function isn't typed by this: without a type of its own, a key is any `string`, and doesn't compile
  declare protected readonly knownErrors?: KnownErrors<this>;

  /**
   * Calls `run`, typically with the app's own remote `command`, showing what `knownErrors` knows beside its field:
   *
   *   protected readonly create = async (id: string) => {
   *     await this.withKnownErrors(() => createUser({ ...this.fields.serialized.all, id }));
   *   };
   *
   * It still throws, so what comes after it in `create` or `save` doesn't run.
   */
  protected async withKnownErrors<T>(run: () => Promise<T>) {
    return await this.fields.withErrors(run, (error) => this.knownErrors?.(error));
  }

  /**
   * `withKnownErrors` for one call with errors of its own, given as `onError` instead of `knownErrors`.
   *
   * Calls `run`, typically with the app's own remote `command`. `onError` returns which field what it threw is about, by
   * its key or itself, such as `item.record.title` for one in an array's item. It shows beside that field, with the
   * error's own `reason` or `message` unless it's given another. One that `onError` returns nothing for shows in the
   * page's header, or in "Add new", above the fields:
   *
   *   protected readonly save = async (id: string) => {
   *     const { email } = this.fields.serialized.all;
   *     await this.withErrors(
   *       () => saveUser({ id, email }),
   *       (error) => {
   *         if (isErrorCode(error, ErrorCode.emailTaken)) {
   *           return { field: 'email' };
   *         }
   *       },
   *     );
   *   };
   *
   * It still throws, so what comes after it in `create` or `save` doesn't run.
   */
  // A method: as a property, an editor with other fields wouldn't be assignable to `ResourceEditor`
  // `F` is inferred from `this`, so that an IDE completes the fields' keys, which it doesn't for a type
  // that depends on `this`
  protected async withErrors<T, F extends Fields<Any, Any>>(
    this: { fields: F },
    run: () => Promise<T>,
    onError: ToRejections<keyof F['record'] & string>,
  ) {
    return await this.fields.withErrors(run, onError);
  }

  /**
   * Runs `cb` busy, once at a time, if every field is valid: `undefined` if it didn't, or if `cb` failed, which the
   * fields then show. Tells the app's other tabs once it has run.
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
        return await this.fields.attempt(async () => {
          const result = await cb();
          notifyDidSave();
          return result;
        });
      });
    } finally {
      asMutable(this).isSaving = false;
    }
  };

  /**
   * Its `create`, `save` and `destroy`, busy; each `undefined` where it doesn't apply. They don't reject: the fields
   * show why one failed. `create` then resolves to `undefined`, and `destroy` to `false`, not `true`.
   */
  readonly withBusy = $derived.by(() => {
    const { id, isNew } = this;

    let create;
    const _create = this.create;
    if (isNew && _create) {
      // The new item's id
      create = () => {
        return this.saving(async () => {
          try {
            await _create(id);
          } catch (error) {
            if (isErrorCode(error, ErrorCode.idTaken)) {
              // Added by an earlier try, whose reply got lost, and the refreshed list with it
              void refreshAll();
              notifyDidSave();
            }
            throw error;
          }
          return id;
        });
      };
    }

    let save;
    let destroy;
    if (!isNew) {
      save = async () => {
        await this.saving(() => this.save(id));
      };
      const _destroy = this.destroy;
      if (_destroy) {
        destroy = () => {
          return this.busy.with(async () => {
            const isDestroyed = await this.fields.attempt(async () => {
              await _destroy(id);
              asMutable(this).isDestroyed = true;
              notifyDidSave();
              return true;
            });
            return isDestroyed ?? false;
          });
        };
      }
    }

    return {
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

  /** Its resource's screen in the admin. */
  readonly backend: ResolvedPathname = $derived.by(() => {
    return routeFor(this.resource);
  });
}
