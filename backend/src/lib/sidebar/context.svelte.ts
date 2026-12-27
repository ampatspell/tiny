import { compact } from '#lib/media-queries.js';
import { addObject, removeObject } from '#lib/utils/array.js';
import { Model, OptionsModel } from '#lib/utils/models.js';
import type { OptionsInput } from '#lib/utils/options.js';
import { createContext } from 'svelte';

type SidebarOptions = {
  /** Opens over the content on a wide screen too, as on a narrow one, where it always does. */
  isCompact: boolean;
  /** Keeps it open while it's compact, whatever closes it. */
  isPinned: boolean;
};

/** A split view's sidebar, which while it's compact, as on a narrow screen, opens and closes from a kebab button. */
export class Sidebar extends OptionsModel<SidebarOptions> {
  private _isOpen = $state(false);

  /** The kebab button that opens it: a click on it is not a click outside the sidebar. */
  reference = $state<HTMLElement>();

  get isCompact() {
    return compact.current || this.opts.isCompact;
  }

  get isOpen() {
    return (this._isOpen || this.opts.isPinned) && this.isCompact;
  }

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

export const createSidebar = (opts: OptionsInput<SidebarOptions>) => {
  return new Sidebar(opts);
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
