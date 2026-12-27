import { compact } from '#lib/media-queries.js';
import { addObject, removeObject } from '#lib/utils/array.js';
import { Model, OptionsModel } from '#lib/utils/models.js';
import type { OptionsInput } from '#lib/utils/options.js';
import { createLocalStorage } from '#lib/utils/local-storage.svelte.js';
import { fitWidth, type Constraints } from '#lib/utils/utils.js';
import { createContext, type Snippet } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import * as v from 'valibot';

const defaults = {
  left: { width: 260, constraints: { min: 200, max: 400 } },
  right: { width: 320, constraints: { min: 260, max: 560 } },
};

// How close to a side of the split view it's dragged to close, or to be over the content
const snapDistance = 80;

const StoredSchema = v.object({
  width: v.pipe(v.number(), v.finite()),
  isOpen: v.boolean(),
});

type Stored = v.InferOutput<typeof StoredSchema>;

type SidebarOptions = {
  /** What its width, and whether it's open, are kept under across reloads and tabs: one for all of the same name. */
  name: string;
  /** What its button calls it, such as `list` in "Open list". @default 'sidebar' */
  label?: string;
  /** The side of the content it's on. */
  side: 'left' | 'right';
  /** Its width, and whether it's open, until that's changed. By default it's open, 260px wide, or 320px on the right. */
  initial?: Stored;
  /** How narrow and wide it can be dragged. @default 200 to 400px, or 260 to 560px on the right */
  constraints?: Constraints;
  /** What it leaves the content beside it, unless it would be narrower than it can be. @default 240 */
  minContentWidth?: number;
  /** Opens over the content on a wide screen too, as on a narrow one, where it always does. @default false */
  isCompact?: boolean;
  /** Keeps it open while it's compact, whatever closes it. @default false */
  isPinned?: boolean;
  /**
   * Can be closed beside the content too, which then has all the room: with its button, or dragged to its side of the
   * split view. Dragged to the other side, it's over the content. @default false
   */
  isCollapsible?: boolean;
  /**
   * How much of the content, from the other side, it leaves uncovered when it's dragged over it. If that's any, what's
   * there can be used meanwhile: clicks and navigating don't put it back. @default 0
   */
  uncovered?: number;
  /** Whether Escape closes it while it's over the content. @default true */
  isEscapable?: boolean;
  /** Its buttons, shown in the header above the split view. */
  accessories?: Snippet;
};

/**
 * A split view's sidebar. While it's compact, as on a narrow screen, it opens over the content from a header button,
 * and otherwise it's beside it, where the button closes and opens it if it's collapsible.
 */
export class Sidebar extends OptionsModel<SidebarOptions> {
  // While it's compact. Otherwise it's as stored
  private isOpenOver = $state(false);

  // Dragged to the other side of the split view, until it's closed or dragged back
  private isFull = $state(false);

  private readonly storage = createLocalStorage(
    `tiny:backend:sidebar:${this.opts.name}`,
    StoredSchema,
    this.opts.initial ?? { width: defaults[this.opts.side].width, isOpen: true },
  );

  /** The split view's whole width, its own included, once it's measured. */
  splitViewWidth = $state<number>();

  /** While its edge is dragged. */
  isResizing = $state(false);

  /** What opens it, such as its buttons in the header above: a click on it is not a click outside the sidebar. */
  reference = $state<HTMLElement>();

  /** Makes the element its `reference`. */
  readonly asReference: Attachment<HTMLElement> = (element) => {
    this.reference = element;
    return () => {
      if (this.reference === element) {
        this.reference = undefined;
      }
    };
  };

  get side() {
    return this.opts.side;
  }

  get label() {
    return this.opts.label ?? 'sidebar';
  }

  get isCompact() {
    return compact.current || !!this.opts.isCompact;
  }

  get isOpen() {
    if (this.isCompact) {
      return this.isOpenOver || !!this.opts.isPinned;
    }
    return !this.opts.isCollapsible || this.storage.current.isOpen;
  }

  /** Whether it's over the content, all of it, instead of beside it. */
  get isOver() {
    return this.isCompact || this.isFull;
  }

  /** Whether it has a button that opens and closes it. */
  get isToggleable() {
    return this.isCompact || !!this.opts.isCollapsible;
  }

  get isEscapable() {
    return this.opts.isEscapable ?? true;
  }

  get accessories() {
    return this.opts.accessories;
  }

  private save(stored: Partial<Stored>) {
    this.storage.current = { ...this.storage.current, ...stored };
  }

  /** As stored, unless that would leave the content too little room, such as in a narrower window, or all there is. */
  get width() {
    const { splitViewWidth } = this;
    if (this.isFull && splitViewWidth !== undefined) {
      return splitViewWidth - this.uncovered;
    }
    return this.fit(this.storage.current.width);
  }

  /** How much of the content it leaves uncovered while it's over it. */
  get uncovered() {
    return this.isCompact ? 0 : (this.opts.uncovered ?? 0);
  }

  private fit(width: number) {
    const { side, constraints = defaults[side].constraints, minContentWidth = 240 } = this.opts;
    return fitWidth(width, { constraints, available: this.splitViewWidth, rest: minContentWidth });
  }

  /**
   * `width` is where it's dragged to. If it's collapsible, close to its own side of the split view it closes, and close
   * to the other it's over the content. Either keeps its last width, and dragged back, it's beside the content again.
   */
  readonly resize = (width: number) => {
    const { isCollapsible } = this.opts;
    const { splitViewWidth = Infinity } = this;
    const isClosed = !!isCollapsible && width <= snapDistance;
    this.isFull = !!isCollapsible && !isClosed && width > splitViewWidth - this.uncovered - snapDistance;
    if (isClosed || this.isFull) {
      this.save({ isOpen: !isClosed });
    } else {
      this.save({ isOpen: true, width: Math.round(this.fit(width)) });
    }
  };

  private setOpen(isOpen: boolean) {
    if (this.isCompact) {
      this.isOpenOver = isOpen;
    } else {
      this.isFull = false;
      this.save({ isOpen });
    }
  }

  readonly open = () => {
    this.setOpen(true);
  };

  readonly toggle = () => {
    this.setOpen(!this.isOpen);
  };

  /** Closes it if it's compact, and otherwise puts it beside the content, if it's over all of it. */
  readonly close = () => {
    this.isOpenOver = false;
    if (!this.uncovered) {
      this.isFull = false;
    }
  };
}

export const createSidebar = (opts: OptionsInput<SidebarOptions>) => {
  return new Sidebar(opts);
};

/** The sidebars of the split views below, for a header above them to show their buttons. */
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

/** Creates a sidebar whose buttons the header above it shows, as its component is made. */
export const useSidebar = (opts: OptionsInput<SidebarOptions>) => {
  const sidebars = useSidebars();
  const sidebar = createSidebar(opts);
  $effect(() => {
    return sidebars.add(sidebar);
  });
  return sidebar;
};
