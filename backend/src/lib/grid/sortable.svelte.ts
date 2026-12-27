import {
  Accessibility,
  AutoScroller,
  DragDropManager,
  PointerActivationConstraints,
  PointerSensor,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/dom';
import { Sortable } from '@dnd-kit/dom/sortable';
import { move } from '@dnd-kit/helpers';
import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { OptionsModel } from '../utils/models.ts';
import { guidFor } from '../utils/object.ts';
import type { OptionsInput } from '../utils/options.ts';

type GridSortableOptions<T> = {
  models: T[];
  /** Dragging a selected model drags all of them. */
  selection: T[];
  isEnabled: boolean;
  /** A drag started with `model`, after the group was taken from the selection. */
  onDragStart?: (model: T) => void;
  onReorder?: (models: T[]) => void;
};

const createManager = () => {
  return new DragDropManager({
    sensors: [
      PointerSensor.configure({
        activationConstraints: (event) => {
          if (event.pointerType === 'touch') {
            return [new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })];
          }
          return [new PointerActivationConstraints.Distance({ value: 5 })];
        },
      }),
    ],
    plugins: (defaults) => {
      return defaults
        .filter((plugin) => {
          // No keyboard dragging: it would make the cells focusable, and describe dragging them with the keys
          return plugin !== Accessibility;
        })
        .map((plugin) => {
          // The grid's overflow only scrolls vertically
          if (plugin === AutoScroller) {
            return AutoScroller.configure({ threshold: { x: 0, y: 0.2 } });
          }
          return plugin;
        });
    },
  });
};

/**
 * Drag and drop reordering for the grid's cells.
 *
 * Svelte owns the DOM order: the sortables are made without dnd-kit's `OptimisticSortingPlugin`, which moves elements
 * itself, and the order while dragging is kept in `order` for the grid to render.
 *
 * Dragging a selected model drags the selection as a group: dnd-kit drags the one cell, the others are taken out of
 * the order while dragging, and are put back next to it, in their order, on drop.
 */
export class GridSortable<T extends object> extends OptionsModel<GridSortableOptions<T>> {
  private readonly models = $derived(this.opts.models);
  private readonly isEnabled = $derived(this.opts.isEnabled && !!this.opts.onReorder);

  private readonly manager = createManager();

  // Ids in their order while dragging, without the group's other models; undefined otherwise
  private order = $state<string[]>();
  private byId: Record<string, T> = {};

  // The model dnd-kit drags, and the models dragged with it, in their order
  private dragged = $state.raw<T>();
  private group = $state.raw<T[]>([]);

  /** The models as the grid shows them: while dragging, in the order they'd be dropped in. */
  readonly ordered = $derived.by(() => {
    if (this.order) {
      return this.order.map((id) => this.byId[id]).filter((model) => model !== undefined);
    }
    return this.models;
  });

  readonly isDragging = $derived(!!this.order);

  constructor(opts: OptionsInput<GridSortableOptions<T>>) {
    super(opts);
    const { manager } = this;
    const cancel = [
      manager.monitor.addEventListener('dragstart', (event) => this.onDragStart(event)),
      manager.monitor.addEventListener('dragover', (event) => this.onDragOver(event)),
      manager.monitor.addEventListener('dragend', (event) => this.onDragEnd(event)),
    ];
    $effect(() => {
      return () => {
        cancel.forEach((fn) => fn());
        manager.destroy();
      };
    });
  }

  private groupFor(model: T) {
    const { selection } = this.opts;
    if (selection.length > 1 && selection.includes(model)) {
      return this.models.filter((curr) => selection.includes(curr));
    }
    return [model];
  }

  private onDragStart(event: DragStartEvent) {
    const { models } = this;
    const { source } = event.operation;
    this.byId = Object.fromEntries(models.map((model) => [guidFor(model), model]));
    const model = source ? this.byId[String(source.id)] : undefined;
    if (!model) {
      return;
    }
    const group = this.groupFor(model);
    this.dragged = model;
    this.group = group;
    this.order = models.filter((curr) => curr === model || !group.includes(curr)).map((curr) => guidFor(curr));
    this.opts.onDragStart?.(model);
  }

  private onDragOver(event: DragOverEvent) {
    const { target } = event.operation;
    // A cell taken out of the order can still be the target, until it's gone
    if (this.order && target && this.order.includes(String(target.id))) {
      this.order = move(this.order, event);
    }
  }

  private onDragEnd(event: DragEndEvent) {
    const { order, dragged, group, models } = this;
    if (order && dragged && !event.canceled) {
      const id = guidFor(dragged);
      const reordered = order.flatMap((curr) => {
        if (curr === id) {
          return group;
        }
        return [this.byId[curr]];
      });
      const isChanged = reordered.some((model, idx) => model !== models[idx]);
      if (isChanged) {
        this.opts.onReorder?.(reordered);
      }
    }
    this.order = undefined;
    this.dragged = undefined;
    this.group = [];
  }

  /** Makes a cell's element sortable; `index` is the cell's index in `ordered`. */
  sortable(model: T, index: () => number): Attachment<HTMLElement> {
    return (element) => {
      const item = untrack(() => {
        return new Sortable(
          {
            id: guidFor(model),
            index: index(),
            element,
            disabled: !this.isEnabled,
            plugins: [],
          },
          this.manager,
        );
      });

      $effect(() => {
        item.index = index();
      });

      $effect(() => {
        item.disabled = !this.isEnabled;
      });

      return () => {
        item.destroy();
      };
    };
  }

  /** How many models are dragged with `model`, while it's the one dragged. */
  countFor(model: T) {
    if (model === this.dragged) {
      return this.group.length;
    }
    return 0;
  }
}

/** Creates a `GridSortable`, as its component is made: it runs an effect. */
export const useGridSortable = <T extends object>(opts: OptionsInput<GridSortableOptions<T>>) => {
  return new GridSortable<T>(opts);
};
