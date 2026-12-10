import { lastObject } from '../utils/array.ts';
import { getter, options, type OptionsInput } from '../utils/options.svelte.ts';

/** How a click changes the selection: `replace` selects only the model, `toggle` adds or removes it, `range` selects from the anchor to it. */
export type GridSelectMode = 'replace' | 'toggle' | 'range';

export const selectModeFor = (e: MouseEvent | KeyboardEvent): GridSelectMode => {
  if (e.shiftKey) {
    return 'range';
  }
  if (e.metaKey || e.ctrlKey) {
    return 'toggle';
  }
  return 'replace';
};

export type GridSelectionOptions<T> = {
  models: T[];
  selection: T[];
  onSelect?: (selection: T[]) => void;
};

/**
 * The grid's selection gestures. The selection itself is the consumer's: it's given as `selection`, and changes go
 * to `onSelect`.
 */
export const createGridSelection = <T>(_opts: OptionsInput<GridSelectionOptions<T>>) => {
  const opts = options(_opts);
  const models = $derived(opts.models);
  const selection = $derived(opts.selection);

  // Where a range starts
  let _anchor = $state.raw<T>();
  // The last model clicked or navigated to, where arrow keys move from
  let _active = $state.raw<T>();

  const anchor = $derived.by(() => {
    if (_anchor !== undefined && selection.includes(_anchor)) {
      return _anchor;
    }
    return lastObject(selection);
  });

  const active = $derived.by(() => {
    if (_active !== undefined && selection.includes(_active)) {
      return _active;
    }
    return lastObject(selection);
  });

  const isSelected = (model: T) => {
    return selection.includes(model);
  };

  const range = (from: T, to: T) => {
    const start = models.indexOf(from);
    const end = models.indexOf(to);
    if (start === -1 || end === -1) {
      return [to];
    }
    return models.slice(Math.min(start, end), Math.max(start, end) + 1);
  };

  const select = (model: T, mode: GridSelectMode = 'replace') => {
    let next: T[];
    if (mode === 'toggle') {
      if (selection.includes(model)) {
        next = selection.filter((selected) => selected !== model);
      } else {
        next = [...selection, model];
      }
      _anchor = model;
    } else if (mode === 'range' && anchor !== undefined) {
      next = range(anchor, model);
    } else {
      next = [model];
      _anchor = model;
    }
    _active = model;
    opts.onSelect?.(next);
  };

  const clear = () => {
    _anchor = undefined;
    _active = undefined;
    opts.onSelect?.([]);
  };

  return options({
    active: getter(() => active),
    isSelected,
    select,
    clear,
  });
};

export type GridSelection<T> = ReturnType<typeof createGridSelection<T>>;
