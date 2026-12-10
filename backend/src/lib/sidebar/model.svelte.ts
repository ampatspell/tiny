import { addObject, removeObject } from '#lib/utils/array.js';
import { getContext, setContext, untrack } from 'svelte';
import { MediaQuery } from 'svelte/reactivity';

// Below this width a split view's sidebar opens over the content from a kebab button instead of taking up a column
const compact = new MediaQuery('max-width: 720px');

/** A split view's sidebar, which on a narrow screen opens and closes from a kebab button. */
export class Sidebar {
  private _isOpen = $state(false);
  private _pins = $state(0);

  /** The kebab button that opens it: a click on it is not a click outside the sidebar. */
  reference = $state<HTMLElement>();

  get isCompact() {
    return compact.current;
  }

  get isOpen() {
    return (this._isOpen || this._pins > 0) && this.isCompact;
  }

  /** Keeps it open, whatever closes it, until the returned function is called. */
  readonly pin = () => {
    // Called from effects, which would otherwise depend on the count they change
    untrack(() => {
      this._pins++;
    });
    return () => {
      this._pins--;
    };
  };

  readonly open = () => {
    this._isOpen = true;
  };

  readonly close = () => {
    this._isOpen = false;
  };

  readonly toggle = () => {
    this._isOpen = !this._isOpen;
  };
}

/** The sidebars of the split views below, for a header above them to show their kebab buttons. */
export class Sidebars {
  readonly all = $state<Sidebar[]>([]);

  readonly add = (sidebar: Sidebar) => {
    addObject(this.all, sidebar);
    return () => {
      removeObject(this.all, sidebar);
    };
  };
}

const key = Symbol('sidebars');

/** The nearest sidebars above, if any: a split view without them keeps its sidebar as a column. */
export const useSidebars = () => {
  return getContext<Sidebars | undefined>(key);
};

export const setSidebars = () => {
  return setContext(key, new Sidebars());
};
