import type { OptionsInput } from '#lib/utils/options.js';
import { lastObject } from '../utils/array.ts';
import { OptionsModel } from '../utils/models.ts';

/** How a click changes the selection: `replace` selects only the model, `toggle` adds or removes it, `range` selects from the anchor to it. */
type GridSelectMode = 'replace' | 'toggle' | 'range';

export const selectModeFor = (e: MouseEvent | KeyboardEvent): GridSelectMode => {
  if (e.shiftKey) {
    return 'range';
  }
  if (e.metaKey || e.ctrlKey) {
    return 'toggle';
  }
  return 'replace';
};

type GridSelectionOptions<T> = {
  models: T[];
  selection: T[];
  onSelect?: (selection: T[]) => void;
};

/**
 * The grid's selection gestures. The selection itself is the consumer's: it's given as `selection`, and changes go
 * to `onSelect`.
 */
class GridSelection<T> extends OptionsModel<GridSelectionOptions<T>> {
  private readonly models = $derived(this.opts.models);
  private readonly selection = $derived(this.opts.selection);

  // The last model a click or key selected or toggled, and the last one clicked or navigated to
  private _anchor = $state.raw<T>();
  private _active = $state.raw<T>();

  /** Where a range starts. */
  private readonly anchor = $derived.by(() => this.selectedOrLast(this._anchor));

  /** Where arrow keys move from. */
  readonly active = $derived.by(() => this.selectedOrLast(this._active));

  /** `model` while it's selected, or else the last one that is. */
  private selectedOrLast(model: T | undefined) {
    if (model !== undefined && this.isSelected(model)) {
      return model;
    }
    return lastObject(this.selection);
  }

  isSelected(model: T) {
    return this.selection.includes(model);
  }

  private range(from: T, to: T) {
    const { models } = this;
    const start = models.indexOf(from);
    const end = models.indexOf(to);
    if (start === -1 || end === -1) {
      return [to];
    }
    return models.slice(Math.min(start, end), Math.max(start, end) + 1);
  }

  select(model: T, mode: GridSelectMode = 'replace') {
    const { selection, anchor } = this;
    let next: T[];
    if (mode === 'toggle') {
      if (this.isSelected(model)) {
        next = selection.filter((selected) => selected !== model);
      } else {
        next = [...selection, model];
      }
      this._anchor = model;
    } else if (mode === 'range' && anchor !== undefined) {
      next = this.range(anchor, model);
    } else {
      next = [model];
      this._anchor = model;
    }
    this._active = model;
    this.opts.onSelect?.(next);
  }

  clear() {
    this._anchor = undefined;
    this._active = undefined;
    this.opts.onSelect?.([]);
  }
}

export const createGridSelection = <T>(opts: OptionsInput<GridSelectionOptions<T>>) => {
  return new GridSelection(opts);
};
