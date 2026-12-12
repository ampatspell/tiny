import { addObject, lastObject, removeObject } from '#lib/utils/array.js';
import { getter, options, type OptionsInput } from '#lib/utils/options.svelte.js';
import type { ComputePositionConfig, ReferenceElement } from '@floating-ui/dom';
import { createContext, tick, type Snippet } from 'svelte';
import { Floater } from '../floater/model.svelte.ts';

export type FloaterOpenOptions<Req, Res> = {
  /** What it is placed by: an element, or a virtual one (a rect), such as for an element in an iframe. */
  reference: ReferenceElement | undefined;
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

export class Floaters {
  readonly all = $state<Floater[]>([]);

  /**
   * Whether `floater` is the one opened last, which a click outside it or Escape closes. Without one, whether no
   * floater is open: what is under them (a split view's sidebar) is then topmost.
   */
  readonly isTopmost = (floater?: Floater) => {
    return lastObject(this.all) === floater;
  };

  private readonly onClosed = async (floater: Floater) => {
    await tick();
    removeObject(this.all, floater);
  };

  readonly open = <Req, Res>(_opts: OptionsInput<FloaterOpenOptions<Req, Res>>) => {
    const opts = options(_opts);
    const { onClosed } = this;
    const floater = new Floater({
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

const [get, set] = createContext<Floaters>();

export const useFloaters = () => {
  return get();
};

export const setFloaters = () => {
  const floaters = new Floaters();
  return set(floaters);
};
