import { Model } from '#lib/utils/options.svelte.js';
import type { Component } from 'svelte';
import type { EntityEditorOptions, EntityRow, EntityTable } from './define';
import type { ResolvedPathname } from '$app/types';
import type { Action } from '#lib/utils/action.svelte.js';

/** The props of an entity's edit component. */
export type EntityEditorProps<E> = {
  /** The editor that is being rendered. */
  editor: E;
};

/**
 * An entity's editor, given to `defineEntities` as its `editor`. Subclasses name the component that edits a row,
 * which gets the editor back as `editor`:
 *
 *   export class MessagesEdit extends EntityEditor<'messages'> {
 *     readonly component = Edit;
 *   }
 */
export abstract class EntityEditor<T extends EntityTable = EntityTable> extends Model<EntityEditorOptions<T>> {
  // No exports and no bindable props: what Svelte types an edit component as
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  abstract readonly component: Component<EntityEditorProps<this>, {}, ''>;

  abstract readonly isSaving: boolean;
  abstract readonly isDirty: boolean;

  abstract readonly save: () => Promise<unknown>;
  abstract readonly rollback: () => unknown;
  readonly destroy?: () => Promise<unknown>;

  readonly frontend?: Action<ResolvedPathname | undefined>;
  abstract readonly admin: ResolvedPathname; // TODO: remove

  readonly isNew = $derived(this.opts.isNew);
  protected readonly data = $derived<EntityRow<T>>(this.opts.data);
}
