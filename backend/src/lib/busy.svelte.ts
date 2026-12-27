import { createContext } from 'svelte';
import { Model } from './utils/models.js';

/** Whether something is running, such as a save: the buttons around it can't be pressed meanwhile. */
export class Busy extends Model {
  private count = $state(0);
  /** Whether anything run `with` it is still running. */
  readonly isBusy = $derived(this.count > 0);

  private readonly inc = () => {
    this.count++;
    let dec = false;
    return () => {
      if (!dec) {
        dec = true;
        this.count--;
      }
    };
  };

  /** Runs `cb`, busy until it's done or fails, and resolves to what it does. */
  readonly with = async <T>(cb: () => Promise<T>) => {
    const dec = this.inc();
    try {
      return await cb();
    } finally {
      dec();
    }
  };
}

const createBusy = () => {
  return new Busy();
};

const [get, set, has] = createContext<Busy>();

/**
 * Gives the component, and what's in it, a `Busy` of its own, apart from the one around it.
 *
 * @internal
 */
export const setBusy = () => {
  return set(createBusy());
};

/**
 * The `Busy` of the page, for a button that runs something: with it, the page's other buttons can't be pressed until
 * it's done. Called as a component is made:
 *
 *   const busy = useBusy();
 *
 *   const onClick = async () => {
 *     await busy.with(() => publishPost({ id }));
 *   };
 */
export const useBusy = () => {
  if (has()) {
    return get();
  }
  return setBusy();
};
