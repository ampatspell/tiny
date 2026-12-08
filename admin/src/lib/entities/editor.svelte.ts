import { Model } from '#lib/utils/options.svelte.js';
import type { Component } from 'svelte';
import type { EntityEditOptions, EntityRow, EntityTable } from './define';

/** The props of an entity's edit component. */
export type EntityEditorProps<E> = {
  /** The editor that rendered it. */
  edit: E;
};

/**
 * An entity's editor, given to `defineEntities` as its `edit`. Subclasses name the component that edits a row,
 * which gets the editor back as `edit`:
 *
 *   export class MessagesEdit extends EntityEditor<'messages'> {
 *     readonly component = Edit;
 *   }
 */
export abstract class EntityEditor<T extends EntityTable = EntityTable> extends Model<EntityEditOptions<T>> {
  // No exports and no bindable props: what Svelte types an edit component as
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  abstract readonly component: Component<EntityEditorProps<this>, {}, ''>;

  readonly isNew = $derived(this.opts.isNew);
  protected readonly data = $derived<EntityRow<T>>(this.opts.data);
}
