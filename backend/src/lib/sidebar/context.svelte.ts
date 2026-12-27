import { compact } from '#lib/media-queries.js';
import { addObject, removeObject } from '#lib/utils/array.js';
import { Model, OptionsModel } from '#lib/utils/models.js';
import type { OptionsInput } from '#lib/utils/options.js';
import { createLocalStorage } from '#lib/utils/local-storage.svelte.js';
import { fitWidth, type Constraints } from '#lib/utils/utils.js';
import { createContext } from 'svelte';
import * as v from 'valibot';

/** The side it's on: `regular` is on the left, `reverse` on the right. */
export type SidebarVariant = 'regular' | 'reverse';

const defaults = {
  regular: { width: 260, constraints: { min: 200, max: 400 } },
  reverse: { width: 320, constraints: { min: 260, max: 560 } },
};

// What it leaves the content beside it, unless it would be narrower than it can be
const minContentWidth = 240;

const StoredSchema = v.pipe(v.number(), v.finite());

type SidebarOptions = {
  variant: SidebarVariant;
  /** Without it, what suits its variant. */
  constraints: Constraints | undefined;
  /** The split view's whole width, the sidebar's included, once it's measured. */
  splitViewWidth: number | undefined;
  /** Opens over the content on a wide screen too, as on a narrow one, where it always does. */
  isCompact: boolean;
  /** Keeps it open while it's compact, whatever closes it. */
  isPinned: boolean;
};

/** A split view's sidebar, which while it's compact, as on a narrow screen, opens and closes from a kebab button. */
export class Sidebar extends OptionsModel<SidebarOptions> {
  private _isOpen = $state(false);

  // One for each variant, not each split view: all lists are as wide, and all files grids' sidebars
  private readonly storage = createLocalStorage(
    `tiny:backend:sidebar:${this.opts.variant}`,
    StoredSchema,
    defaults[this.opts.variant].width,
  );

  /** While its edge is dragged. */
  isResizing = $state(false);

  /** The kebab button that opens it: a click on it is not a click outside the sidebar. */
  reference = $state<HTMLElement>();

  get isCompact() {
    return compact.current || this.opts.isCompact;
  }

  get isOpen() {
    return (this._isOpen || this.opts.isPinned) && this.isCompact;
  }

  /** As stored, unless that would leave the content too little room, such as in a narrower window. */
  get width() {
    return this.fit(this.storage.current);
  }

  private fit(width: number) {
    const { variant, constraints = defaults[variant].constraints, splitViewWidth } = this.opts;
    return fitWidth(width, { constraints, available: splitViewWidth, rest: minContentWidth });
  }

  readonly resize = (width: number) => {
    this.storage.current = Math.round(this.fit(width));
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
