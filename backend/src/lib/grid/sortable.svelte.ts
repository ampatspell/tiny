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
import { guidFor } from '../utils/object.ts';
import { getter, options, type OptionsInput } from '../utils/options.ts';

type GridSortableOptions<T> = {
  models: T[];
  /** Dragging a selected model drags all of them. */
  selection: T[];
  isEnabled: boolean;
  /** A drag started with `model`, after the group was taken from the selection. */
  onDragStart?: (model: T) => void;
  onReorder?: (models: T[]) => void;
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
export const useGridSortable = <T extends object>(_opts: OptionsInput<GridSortableOptions<T>>) => {
  const opts = options(_opts);
  const models = $derived(opts.models);
  const onReorder = $derived(opts.onReorder);
  const isEnabled = $derived(opts.isEnabled && !!onReorder);

  const idFor = (model: T) => {
    return guidFor(model);
  };

  // Ids in their order while dragging, without the group's other models; undefined otherwise
  let order = $state<string[]>();
  let byId: Record<string, T> = {};

  // The model dnd-kit drags, and the models dragged with it, in their order
  let dragged = $state.raw<T>();
  let group = $state.raw<T[]>([]);

  const ordered = $derived.by(() => {
    if (order) {
      return order.map((id) => byId[id]).filter((model) => model !== undefined);
    }
    return models;
  });

  const isDragging = $derived(!!order);

  const manager = new DragDropManager({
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

  const groupFor = (model: T) => {
    const selection = opts.selection;
    if (selection.length > 1 && selection.includes(model)) {
      return models.filter((curr) => selection.includes(curr));
    }
    return [model];
  };

  const onDragStart = (event: DragStartEvent) => {
    const { source } = event.operation;
    byId = Object.fromEntries(models.map((model) => [idFor(model), model]));
    const model = source ? byId[String(source.id)] : undefined;
    if (!model) {
      return;
    }
    dragged = model;
    group = groupFor(model);
    order = models.filter((curr) => curr === model || !group.includes(curr)).map(idFor);
    opts.onDragStart?.(model);
  };

  const onDragOver = (event: DragOverEvent) => {
    const { target } = event.operation;
    // A cell taken out of the order can still be the target, until it's gone
    if (order && target && order.includes(String(target.id))) {
      order = move(order, event);
    }
  };

  const onDragEnd = (event: DragEndEvent) => {
    if (order && dragged && !event.canceled) {
      const id = idFor(dragged);
      const reordered = order.flatMap((curr) => {
        if (curr === id) {
          return group;
        }
        return [byId[curr]];
      });
      const isChanged = reordered.some((model, idx) => model !== models[idx]);
      if (isChanged) {
        onReorder?.(reordered);
      }
    }
    order = undefined;
    dragged = undefined;
    group = [];
  };

  const cancel = [
    manager.monitor.addEventListener('dragstart', onDragStart),
    manager.monitor.addEventListener('dragover', onDragOver),
    manager.monitor.addEventListener('dragend', onDragEnd),
  ];

  $effect(() => {
    return () => {
      cancel.forEach((fn) => fn());
      manager.destroy();
    };
  });

  /** Makes a cell's element sortable; `index` is the cell's index in `ordered`. */
  const sortable = (model: T, index: () => number): Attachment<HTMLElement> => {
    return (element) => {
      const item = untrack(() => {
        return new Sortable(
          {
            id: idFor(model),
            index: index(),
            element,
            disabled: !isEnabled,
            plugins: [],
          },
          manager,
        );
      });

      $effect(() => {
        item.index = index();
      });

      $effect(() => {
        item.disabled = !isEnabled;
      });

      return () => {
        item.destroy();
      };
    };
  };

  /** How many models are dragged with `model`, while it's the one dragged. */
  const countFor = (model: T) => {
    if (model === dragged) {
      return group.length;
    }
    return 0;
  };

  return options({
    ordered: getter(() => ordered),
    countFor,
    isDragging: getter(() => isDragging),
    isEnabled: getter(() => isEnabled),
    sortable,
  });
};

export type GridSortable<T extends object> = ReturnType<typeof useGridSortable<T>>;
