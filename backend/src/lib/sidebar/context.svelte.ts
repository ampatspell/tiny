import { compact } from '#lib/media-queries.js';
import { addObject, removeObject } from '#lib/utils/array.js';
import { Model } from '#lib/utils/models.js';
import { createContext, untrack } from 'svelte';

/** A split view's sidebar, which on a narrow screen opens and closes from a kebab button. */
export class Sidebar extends Model {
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

export const createSidebar = () => {
  return new Sidebar();
};

/** The sidebars of the split views below, for a header above them to show their kebab buttons. */
class Sidebars extends Model {
  readonly all = $state<Sidebar[]>([]);

  readonly add = (sidebar: Sidebar) => {
    addObject(this.all, sidebar);
    return () => {
      removeObject(this.all, sidebar);
    };
  };
}

const createSidebars = () => {
  return new Sidebars();
};

const [get, set, has] = createContext<Sidebars>();

/** The nearest sidebars above. */
export const useSidebars = () => {
  if (!has()) {
    return setSidebars();
  }
  return get();
};

export const setSidebars = () => {
  return set(createSidebars());
};
