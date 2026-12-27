import { useResources } from '#lib/resources/context.svelte.js';
import { createLocalStorage } from '#lib/utils/local-storage.svelte.js';
import type { ResolvedPathname } from '$app/types';
import { createContext, untrack } from 'svelte';
import { Model, OptionsModel } from '#lib/utils/models.js';
import { type OptionsInput } from '#lib/utils/options.js';
import * as v from 'valibot';

const minPreviewWidth = 240;
const minBackendWidth = 316;
const defaultPreviewWidth = 480;

const clampWidth = (width: number) => {
  return Math.max(minPreviewWidth, Math.round(width));
};

// A field missing or out of range keeps the rest of what was stored
const StoredSchema = v.object({
  isOpen: v.optional(v.boolean(), false),
  width: v.optional(v.pipe(v.number(), v.finite(), v.transform(clampWidth)), defaultPreviewWidth),
  isFollowing: v.optional(v.boolean(), true),
});

type Stored = v.InferOutput<typeof StoredSchema>;

/** The sidebar on the backend's right which shows the app's site, kept open and at its width across reloads and tabs. */
type PreviewOptions = {
  /** The backend's whole width, the preview's included, once it's measured. */
  backendWidth: number | undefined;
};

class Preview extends OptionsModel<PreviewOptions> {
  private readonly storage = createLocalStorage('tiny:backend:preview', StoredSchema, {
    isOpen: false,
    width: defaultPreviewWidth,
    isFollowing: true,
  });

  /** While its edge is dragged it stays, collapsed or not, so the drag can open it again. */
  isResizing = $state(false);

  get isOpen() {
    return this.storage.current.isOpen;
  }

  constructor(opts: OptionsInput<PreviewOptions>) {
    super(opts);
    // A window too narrow for it closes it, and widening the window again doesn't reopen it
    $effect(() => {
      if (this.isOpen && !this.hasRoom) {
        untrack(() => this.close());
      }
    });
  }

  get isVisible() {
    return this.isOpen || this.isResizing;
  }

  // Whether it fits at its narrowest, once the backend's width is known
  private get hasRoom() {
    return this.fit(minPreviewWidth) >= minPreviewWidth;
  }

  /** As stored, unless that would leave the backend too little room, such as in a narrower window. */
  get previewWidth() {
    return this.fit(this.storage.current.width);
  }

  // Leaves the backend beside it its room, once its width is known
  private fit(width: number) {
    const backendWidth = this.opts.backendWidth;
    if (backendWidth === undefined) {
      return width;
    }
    return Math.min(width, backendWidth - minBackendWidth);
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

  /**
   * Dragged narrower than it can be, it collapses, keeping the width it had; dragged wider again, it opens.
   * It stops where the backend would have too little room.
   */
  readonly resize = (width: number) => {
    width = this.fit(width);
    if (width < minPreviewWidth) {
      this.close();
    } else {
      this.save({ isOpen: true, width: clampWidth(width) });
    }
  };
}

const createPreview = (opts: OptionsInput<PreviewOptions>) => {
  return new Preview(opts);
};

const [get, set] = createContext<Preview>();

export const setPreview = (opts: OptionsInput<PreviewOptions>) => {
  return set(createPreview(opts));
};

export const usePreview = () => {
  return get();
};

// The path of a URL typed relative to the current one, if it stays on its origin
const sameOriginPath = (value: string, current: Location) => {
  const url = URL.parse(value, current.href);
  if (url?.origin === current.origin) {
    return `${url.pathname}${url.search}${url.hash}`;
  }
};

// After the iframe's page is replaced with one it was replaced away from, Chrome can list that page twice and
// leave the current entry out (index -1), while canGoBack still says it can go back, to the same page
const canTraverse = (navigation: Navigation) => {
  const index = navigation.currentEntry?.index ?? -1;
  return {
    back: index > 0,
    forward: index !== -1 && index < navigation.entries().length - 1,
  };
};

/** The preview's iframe, browsed from its header: its path, and going back, forward, reloading and to a typed URL. */
class PreviewFrame extends Model {
  protected readonly meta = this.defineMeta({ serialized: ['path'] });

  private readonly preview: Preview;

  iframe = $state<HTMLIFrameElement>();

  /** Where the iframe starts. It follows the backend only until the iframe's first load: later, it would reload it. */
  src = $state<ResolvedPathname>('/');

  path = $state<string>();
  canGoBack = $state(false);
  canGoForward = $state(false);

  // Until then, following sets src: the follow effect can run before bind:this gives the iframe
  private isLoaded = false;

  private readonly resources = useResources();

  private unlisten?: () => void;

  constructor(preview: Preview) {
    super();
    this.preview = preview;
    this.src = untrack(() => this.followed) ?? '/';

    // The page names its resource in an effect of its own, which can run after the iframe was created
    $effect(() => {
      const followed = this.followed;
      if (followed) {
        untrack(() => this.follow(followed));
      }
    });

    $effect(() => {
      return () => {
        this.unlisten?.();
      };
    });
  }

  /** The public page of the backend's current screen, while the preview follows it. */
  private get followed() {
    if (this.preview.isFollowing) {
      return this.resources.path;
    }
  }

  // Already there, such as after following it from the site, it isn't loaded again
  private follow(path: ResolvedPathname) {
    if (this.isLoaded) {
      if (this.path !== path) {
        this.load(path, 'replace');
      }
    } else {
      this.src = path;
    }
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
    this.path = `${pathname}${search}${hash}`;
    // Without the Navigation API both stay enabled, as the iframe's history can't be told apart from the backend's
    const can = win.navigation ? canTraverse(win.navigation) : { back: true, forward: true };
    this.canGoBack = can.back;
    this.canGoForward = can.forward;
  };

  /** Each load is a new document, with its own listeners. SvelteKit navigates in it without loading. */
  readonly onLoad = () => {
    const win = this.window;
    if (!win) {
      return;
    }
    this.isLoaded = true;
    this.sync();
    this.unlisten?.();
    this.unlisten = this.listen(win);
  };

  // Until the next load, or until the frame is gone
  private listen(win: Window) {
    win.navigation?.addEventListener('currententrychange', this.sync);
    win.addEventListener('popstate', this.sync);
    win.addEventListener('hashchange', this.sync);
    return () => {
      win.navigation?.removeEventListener('currententrychange', this.sync);
      win.removeEventListener('popstate', this.sync);
      win.removeEventListener('hashchange', this.sync);
    };
  }

  // The iframe shares the tab's history with the backend, so history.back() can move the backend instead.
  // The Navigation API stays within the iframe's own entries.
  readonly back = () => {
    const win = this.window;
    if (win?.navigation) {
      if (canTraverse(win.navigation).back) {
        win.navigation.back();
      }
    } else {
      win?.history.back();
    }
  };

  readonly forward = () => {
    const win = this.window;
    if (win?.navigation) {
      if (canTraverse(win.navigation).forward) {
        win.navigation.forward();
      }
    } else {
      win?.history.forward();
    }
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
      this.load(path, 'push');
    }
  };

  // A path on the site, even before the iframe has loaded it, while its window is still about:blank.
  // Following replaces the page it leaves, adding nothing to the tab's history; a typed path can be gone back from.
  private load(path: string, history: 'push' | 'replace') {
    const win = this.window;
    if (!win) {
      return;
    }
    // Shown right away, rather than the path it leaves until the new one loads
    this.path = path;
    if (history === 'push') {
      win.location.assign(path);
    } else {
      win.location.replace(path);
    }
  }
}

export const usePreviewFrame = (preview: Preview) => {
  return new PreviewFrame(preview);
};
