import { browser } from '$app/env';
import {
  offset as _offset,
  flip,
  shift,
  type ComputePositionConfig,
  type Middleware,
  type MiddlewareReturn,
  type OffsetOptions,
  type Placement,
} from '@floating-ui/dom';

/** Beside the reference, `offset` from it: below it, at its start, without a `placement`, or where there's room. */
export const basic = (opts?: { placement?: Placement; offset?: OffsetOptions }): ComputePositionConfig => {
  const { placement = 'bottom-start', offset = 3 } = opts ?? {};
  return {
    placement,
    middleware: [_offset(offset), flip(), shift({ padding: 5 })],
  };
};

/** In the middle of the window. */
export const center = (): ComputePositionConfig => {
  const middleware: Middleware = {
    name: 'center',
    fn: async (arg): Promise<MiddlewareReturn> => {
      const floating = arg.rects.floating;
      const body = document.body;
      return {
        x: body.clientWidth / 2 - floating.width / 2,
        y: body.clientHeight / 2 - floating.height / 2,
      };
    },
  };
  return {
    middleware: [middleware],
    strategy: 'fixed',
  };
};

let pos = { x: 0, y: 0 };

if (browser) {
  window.addEventListener('mousemove', (e) => {
    const x = e.clientX;
    const y = e.clientY;
    pos = { x, y };
  });
}

/** Where the mouse is. */
export const mouse = (): ComputePositionConfig => {
  const middleware: Middleware = {
    name: 'mouse',
    fn: async (): Promise<MiddlewareReturn> => {
      return pos;
    },
  };
  return {
    placement: 'bottom-start',
    middleware: [middleware, _offset(10), flip(), shift({ padding: 5 })],
  };
};
