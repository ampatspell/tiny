import { useResources } from '#lib/resources/context.svelte.js';
import { createLocalStorage } from '#lib/utils/local-storage.svelte.js';
import type { ResolvedPathname } from '$app/types';
import { createContext, untrack } from 'svelte';
import { createSidebar, useSidebars } from '#lib/sidebar/context.svelte.js';
import { isShortcut } from '#lib/utils/dom.js';
import { Model } from '#lib/utils/models.js';
import { getter } from '#lib/utils/options.js';
import * as v from 'valibot';

const StoredSchema = v.object({
  isFollowing: v.boolean(),
});

/** The sidebar on the backend's right which shows the app's site. */
class Preview extends Model {
  private readonly storage = createLocalStorage('tiny:backend:preview', StoredSchema, { isFollowing: true });

  private readonly sidebars = useSidebars();

  // The lists beside the content, such as of galleries: chosen from while the preview takes up the rest
  private readonly lists = $derived(this.sidebars.all.filter((sidebar) => !sidebar.isOver));

  readonly sidebar = createSidebar({
    name: 'preview',
    side: 'right',
    initial: { width: 480, isOpen: false },
    constraints: { min: 240, max: Infinity },
    minContentWidth: 280,
    isCollapsible: true,
    uncovered: getter(() => this.lists.reduce((sum, list) => sum + list.width, 0)),
    isEscapable: false,
  });

  /** Whether the site follows the backend's screens to their public pages. */
  get isFollowing() {
    return this.storage.current.isFollowing;
  }

  readonly toggleFollowing = () => {
    this.storage.current = { isFollowing: !this.isFollowing };
  };

  /** Shows or hides it if its shortcut, ⌘. or Ctrl+., was pressed, and returns whether it was. */
  readonly onKey = (e: KeyboardEvent) => {
    if (!isShortcut(e, '.')) {
      return false;
    }
    e.preventDefault();
    this.sidebar.toggle();
    return true;
  };
}

const createPreview = () => {
  return new Preview();
};

const [get, set, has] = createContext<Preview>();

export const setPreview = () => {
  return set(createPreview());
};

export const usePreview = () => {
  return get();
};

/** Whether there's a preview: only in the admin, not on an app's page in `tiny.svelte`. */
export const hasPreview = () => {
  return has();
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
    // While the focus is in the iframe, the backend's window doesn't get what's pressed
    win.addEventListener('keydown', this.preview.onKey);
    return () => {
      win.navigation?.removeEventListener('currententrychange', this.sync);
      win.removeEventListener('popstate', this.sync);
      win.removeEventListener('hashchange', this.sync);
      win.removeEventListener('keydown', this.preview.onKey);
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
