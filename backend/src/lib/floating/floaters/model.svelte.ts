import { addObject, lastObject, removeObject } from '#lib/utils/array.js';
import { Model } from '#lib/utils/models.js';
import { getter, options, type OptionsInput } from '#lib/utils/options.js';
import type { ComputePositionConfig } from '@floating-ui/dom';
import { createContext, tick, type Snippet } from 'svelte';
import { createFloater, type Floater } from '../floater/model.svelte.ts';

/** What a floater shows, and where. */
export type FloaterOpenOptions<Req, Res> = {
  /** What it opens beside, and stays beside as the page scrolls. */
  reference: HTMLElement | undefined;
  /** Where: `basic()`, `center()` or `mouse()` from `@ampatspell/tiny/floating/position`, or one of floating-ui's. */
  position: ComputePositionConfig;
  /** What's in it: it's given the `request`, `resolve`, to close it with a response, and `close`, to close it without. */
  snippet: Snippet<
    [
      {
        request: Req;
        resolve: (res: Res) => void;
        close: () => void;
      },
    ]
  >;
  /** What the snippet is given to show. */
  request: NoInfer<Req>;
  /** The response if it's closed by Escape, or a click outside it, such as `null`. Without it, those don't close it. */
  close?: Res | undefined;
};

/** The popups over the page: dropdowns, confirmations and an app's own. */
export class Floaters extends Model {
  /** Those that are open, the one opened last at the end. */
  readonly all = $state<Floater[]>([]);

  /** Whether no floater is open: what is under them (a split view's sidebar) is then topmost. */
  readonly isEmpty = $derived(this.all.length === 0);

  /** Whether `floater` is the one opened last, which a click outside it or Escape closes. */
  readonly isTopmost = (floater: Floater) => {
    return lastObject(this.all) === floater;
  };

  private readonly onClosed = async (floater: Floater) => {
    await tick();
    removeObject(this.all, floater);
  };

  /**
   * Opens one. It's returned with its `response`, a promise of what its snippet resolves to:
   *
   *   const { response } = floaters.open({ snippet, request, reference, position: basic(), close: null });
   */
  readonly open = <Req, Res>(_opts: OptionsInput<FloaterOpenOptions<Req, Res>>) => {
    const opts = options(_opts);
    const { onClosed } = this;
    const floater = createFloater({
      reference: getter(() => opts.reference),
      position: getter(() => opts.position),
      snippet: getter(() => opts.snippet),
      request: getter(() => opts.request),
      close: getter(() => opts.close),
      onClosed,
    });
    addObject(this.all, floater);
    return floater;
  };
}

const createFloaters = () => {
  return new Floaters();
};

const [get, set, has] = createContext<Floaters>();

/** The page's popups, in the admin or on a page in `tiny.svelte`. Called as a component is made. */
export const useFloaters = () => {
  return get();
};

/**
 * Whether there are floaters above: `_tiny.svelte` sets them, so whether this is in one.
 *
 * @internal
 */
export const hasFloaters = () => {
  return has();
};

/**
 * Sets the popups for everything below, which `Floaters` renders.
 *
 * @internal
 */
export const setFloaters = () => {
  const floaters = createFloaters();
  return set(floaters);
};
