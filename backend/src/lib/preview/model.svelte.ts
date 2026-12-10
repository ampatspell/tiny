import { useLocalStorage } from '#lib/utils/local-storage.svelte.js';
import * as v from 'valibot';

const minWidth = 240;
const defaultWidth = 480;

const clampWidth = (width: number) => {
  return Math.max(minWidth, Math.round(width));
};

// A field missing or out of range keeps the rest of what was stored
const StoredSchema = v.object({
  isOpen: v.optional(v.boolean(), false),
  width: v.optional(v.pipe(v.number(), v.finite(), v.transform(clampWidth)), defaultWidth),
});

type Stored = v.InferOutput<typeof StoredSchema>;

/** The sidebar on the backend's right which shows the app's site, kept open and at its width across reloads and tabs. */
export class Preview {
  private readonly storage = useLocalStorage('tiny:backend:preview', StoredSchema, {
    isOpen: false,
    width: defaultWidth,
  });

  minWidth = minWidth;

  /** While its edge is dragged it stays, collapsed or not, so the drag can open it again. */
  isResizing = $state(false);

  get isOpen() {
    return this.storage.current.isOpen;
  }

  get isVisible() {
    return this.isOpen || this.isResizing;
  }

  get width() {
    return this.storage.current.width;
  }

  private save(stored: Partial<Stored>) {
    this.storage.current = { ...this.storage.current, ...stored };
  }

  readonly open = () => {
    this.save({ isOpen: true });
  };

  readonly close = () => {
    this.save({ isOpen: false });
  };

  readonly toggle = () => {
    this.save({ isOpen: !this.isOpen });
  };

  /** Dragged narrower than it can be, it collapses, keeping the width it had; dragged wider again, it opens. */
  readonly resize = (width: number) => {
    if (width < minWidth) {
      this.close();
    } else {
      this.save({ isOpen: true, width: clampWidth(width) });
    }
  };
}
