import {
  Accessibility,
  AutoScroller,
  DragDropManager,
  PointerActivationConstraints,
  PointerSensor,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/dom';
import { Sortable } from '@dnd-kit/dom/sortable';
import { move } from '@dnd-kit/helpers';
import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { getter, guidFor, options, type OptionsInput } from '../utils/options.svelte.ts';

export type GridSortableOptions<T> = {
  models: T[];
  isEnabled: boolean;
  onReorder?: (models: T[]) => void;
};

/**
 * Drag and drop reordering for the grid's cells.
 *
 * Svelte owns the DOM order: the sortables are made without dnd-kit's `OptimisticSortingPlugin`, which moves elements
 * itself, and the order while dragging is kept in `order` for the grid to render.
 */
export const createGridSortable = <T extends object>(_opts: OptionsInput<GridSortableOptions<T>>) => {
  const opts = options(_opts);
  const models = $derived(opts.models);
  const onReorder = $derived(opts.onReorder);
  const isEnabled = $derived(opts.isEnabled && !!onReorder);

  const idFor = (model: T) => {
    return guidFor(model);
  };

  // Ids in their order while dragging, undefined otherwise
  let order = $state<string[]>();
  let byId: Record<string, T> = {};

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

  const onDragStart = () => {
    byId = Object.fromEntries(models.map((model) => [idFor(model), model]));
    order = models.map(idFor);
  };

  const onDragOver = (event: DragOverEvent) => {
    if (order) {
      order = move(order, event);
    }
  };

  const onDragEnd = (event: DragEndEvent) => {
    if (order && !event.canceled) {
      const reordered = ordered;
      const isChanged = reordered.some((model, idx) => model !== models[idx]);
      if (isChanged) {
        onReorder?.(reordered);
      }
    }
    order = undefined;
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

  return options({
    ordered: getter(() => ordered),
    isDragging: getter(() => isDragging),
    isEnabled: getter(() => isEnabled),
    sortable,
  });
};

export type GridSortable<T extends object> = ReturnType<typeof createGridSortable<T>>;
