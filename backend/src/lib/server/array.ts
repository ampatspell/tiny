import '$app/server'; // throws if imported on the client
import { isHttpError } from '@sveltejs/kit';
import * as v from 'valibot';
import type { ArrayChange } from '../fields/models/types.svelte.ts';
import { omit } from '../utils/object';

export type { ArrayChange };

// An added item's, which the browser makes: only as `createId` makes them, for one that's stored
const AddedIdSchema = v.pipe(v.string(), v.regex(/^[A-Za-z0-9]{20}$/, 'Not an id'));

/**
 * A remote function's schema for an array field's changes (its `serialized.dirty`), given its items' own entries:
 * each item added with all of them and its new `id`, updated with those that changed, or deleted, by `id`:
 *
 *   files: v.optional(arrayChanges({ name: v.string(), position: v.number(), fileId: v.string() })),
 */
export const arrayChanges = <E extends v.ObjectEntries>(entries: E) => {
  const partial = v.partial(v.object(entries));
  return v.array(
    v.variant('state', [
      v.object({ ...entries, state: v.literal('added'), id: AddedIdSchema }),
      v.object({ ...partial.entries, state: v.literal('updated'), id: v.string() }),
      v.object({ state: v.literal('deleted'), id: v.string() }),
    ]),
  );
};

/** An added item's values, without its `id`, from its change. */
type ArrayChangeItem<C> = C extends { state: 'added' } ? Omit<C, 'state' | 'id'> : never;

/** What `handleArrayChanges` does with each change. */
export type ArrayChangesHandler<T> = {
  /** Inserts an added item, with the `id` it has: the editor knows it by that once it's saved. */
  added: (item: T & { id: string }) => Promise<void>;
  /** Updates the item `id` with what changed: only called with some. */
  updated: (id: string, changes: Partial<T>) => Promise<void>;
  /** Deletes the item `id`. */
  deleted: (id: string) => Promise<void>;
};

/** Calls `run`, telling an `error()` it throws which change it's about, unless it says so itself. */
const withIndex = async (index: number, run: () => Promise<void>) => {
  try {
    await run();
  } catch (err) {
    if (isHttpError(err)) {
      err.body.index ??= index;
    }
    throw err;
  }
};

/**
 * Hands each of an array field's changes, as `arrayChanges` validated them, to `handler`, one at a time and in order:
 * deleted first, then updated, then added. Nothing if there are none:
 *
 *   await handleArrayChanges(files, {
 *     added: async (item) => { … },
 *     updated: async (id, changes) => { … },
 *     deleted: async (id) => { … },
 *   });
 *
 * An `error()` one of them throws gets the change's `index` in `changes`, for the editor to find its item with the
 * field's `itemForChange()`.
 */
export const handleArrayChanges = async <C extends ArrayChange, T extends object = ArrayChangeItem<C>>(
  changes: C[] | undefined,
  handler: ArrayChangesHandler<T>,
) => {
  if (!changes) {
    return;
  }
  // `C` is the schema's output, an `ArrayChange<T>`
  const all = changes as ArrayChange<T>[];
  for (const [index, change] of all.entries()) {
    if (change.state === 'deleted') {
      await withIndex(index, () => handler.deleted(change.id));
    }
  }
  for (const [index, change] of all.entries()) {
    if (change.state === 'updated') {
      const updates = omit(change, ['state', 'id']) as Partial<T>;
      if (Object.keys(updates).length) {
        await withIndex(index, () => handler.updated(change.id, updates));
      }
    }
  }
  for (const [index, change] of all.entries()) {
    if (change.state === 'added') {
      await withIndex(index, () => handler.added(omit(change, ['state']) as T & { id: string }));
    }
  }
};
