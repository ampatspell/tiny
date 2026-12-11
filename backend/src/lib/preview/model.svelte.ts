import { useResources } from '#lib/resources/context.svelte.js';
import { useLocalStorage } from '#lib/utils/local-storage.svelte.js';
import type { ResolvedPathname } from '$app/types';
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
  isFollowing: v.optional(v.boolean(), true),
});

type Stored = v.InferOutput<typeof StoredSchema>;

/** The sidebar on the backend's right which shows the app's site, kept open and at its width across reloads and tabs. */
export class Preview {
  private readonly storage = useLocalStorage('tiny:backend:preview', StoredSchema, {
    isOpen: false,
    width: defaultWidth,
    isFollowing: true,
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

  /** Whether the site follows the backend's screens to their public pages. */
  get isFollowing() {
    return this.storage.current.isFollowing;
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

  readonly toggleFollowing = () => {
    this.save({ isFollowing: !this.isFollowing });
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

export const usePreview = () => {
  return new Preview();
};

// The path of a URL typed relative to the current one, if it stays on its origin
const sameOriginPath = (value: string, current: Location) => {
  const { origin, pathname, search, hash } = new URL(value, current.href);
  if (origin === current.origin) {
    return `${pathname}${search}${hash}`;
  }
};

/** The preview's iframe, browsed from its header: its URL, and going back, forward, reloading and to a typed URL. */
export class PreviewFrame {
  private readonly preview: Preview;

  iframe = $state<HTMLIFrameElement>();

  /** Where the iframe starts, as it is when it is created: changing it would load the site again. */
  readonly src: ResolvedPathname;

  url = $state<string>();
  canGoBack = $state(false);
  canGoForward = $state(false);

  private readonly resources = useResources();

  constructor(preview: Preview) {
    this.preview = preview;
    this.src = '/';

    $effect(() => {
      console.log(this.resources.current);
      console.log(this.resources.stack);
    });
  }

  // The site is on the backend's origin, so its window can be read and driven
  private get window() {
    return this.iframe?.contentWindow ?? undefined;
  }

  private readonly sync = () => {
    const win = this.window;
    if (!win) {
      return;
    }
    const { pathname, search, hash } = win.location;
    this.url = `${pathname}${search}${hash}`;
    // Without the Navigation API both stay enabled, as the iframe's history can't be told apart from the backend's
    this.canGoBack = win.navigation?.canGoBack ?? true;
    this.canGoForward = win.navigation?.canGoForward ?? true;
  };

  /** Each load is a new document, with its own listeners. SvelteKit navigates in it without loading. */
  readonly onLoad = () => {
    const win = this.window;
    if (!win) {
      return;
    }
    this.sync();
    win.navigation?.addEventListener('currententrychange', this.sync);
    win.addEventListener('popstate', this.sync);
    win.addEventListener('hashchange', this.sync);
  };

  readonly back = () => {
    this.window?.history.back();
  };

  readonly forward = () => {
    this.window?.history.forward();
  };

  readonly reload = () => {
    this.window?.location.reload();
  };

  /** Stays on the site's origin, which keeps its window readable. */
  readonly navigate = (value: string) => {
    const win = this.window;
    if (!win) {
      return;
    }
    const path = sameOriginPath(value.trim() || '/', win.location);
    if (path) {
      // Shown right away, rather than the URL it leaves until the new one loads
      this.url = path;
      win.location.assign(path);
    }
  };
}

export const usePreviewFrame = (preview: Preview) => {
  return new PreviewFrame(preview);
};
