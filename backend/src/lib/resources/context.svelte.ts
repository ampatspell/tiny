import { createContext, untrack } from 'svelte';
import type { AnyResourceEditor, BaseResourceOptions } from './define';

export type Model = AnyResourceEditor | BaseResourceOptions;

type Fn = () => Model;

class StackItem {
  private readonly fn: Fn;

  constructor(fn: Fn) {
    this.fn = fn;
  }

  readonly action = $derived.by(() => this.fn().frontend);

  readonly url = $derived.by(() => {
    const action = this.action;
    if (action?.action && !action.isDisabled && !action.isHidden) {
      return action.action;
    }
  });
}

export class Resources {
  stack = $state.raw<StackItem[]>([]);
  readonly current = $derived(this.stack.toReversed().find((item) => !!item.url)?.url);

  // Call while a component initializes: the item leaves the stack when that component is destroyed.
  register(fn: Fn) {
    const item = new StackItem(fn);
    untrack(() => {
      this.stack = [...this.stack, item];
    });
    $effect(() => {
      return () => {
        untrack(() => {
          this.stack = this.stack.filter((entry) => entry !== item);
        });
      };
    });
  }
}

const [get, set] = createContext<Resources>();

export const setResources = () => {
  return set(new Resources());
};

export const useResources = () => {
  return get();
};
