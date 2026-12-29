import { addObject, lastObject, removeObject } from '#lib/utils/array.js';
import { Model } from '#lib/utils/models.js';
import { getter, options, type OptionsInput } from '#lib/utils/options.js';
import type { ComputePositionConfig } from '@floating-ui/dom';
import { createContext, tick, type Snippet } from 'svelte';
import { createFloater, type Floater } from '../floater/model.svelte.ts';

export type FloaterOpenOptions<Req, Res> = {
  reference: HTMLElement | undefined;
  position: ComputePositionConfig;
  snippet: Snippet<
    [
      {
        request: Req;
        resolve: (res: Res) => void;
        close: () => void;
      },
    ]
  >;
  request: NoInfer<Req>;
  close?: Res | undefined;
};

export class Floaters extends Model {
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

export const useFloaters = () => {
  return get();
};

/** Whether there are floaters above: `_tiny.svelte` sets them, so whether this is in one. */
export const hasFloaters = () => {
  return has();
};

export const setFloaters = () => {
  const floaters = createFloaters();
  return set(floaters);
};
