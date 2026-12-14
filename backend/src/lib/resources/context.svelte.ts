import { createContext } from 'svelte';
import type { AnyResourceEditor, BaseResourceOptions } from './define';
import { asEnabled } from '#lib/utils/action.svelte.js';

export class Resources {
  private _resource = $state.raw<BaseResourceOptions>();
  private _editor = $state.raw<AnyResourceEditor>();

  // An editor without a public page of its own, such as a daily photo's, has its resource's
  private readonly frontend = $derived(this._editor?.frontend ?? this._resource?.frontend);

  readonly path = $derived(asEnabled(this.frontend)?.action);

  resource(fn: () => BaseResourceOptions) {
    $effect(() => {
      this._resource = fn();
      return () => {
        this._resource = undefined;
      };
    });
  }

  editor(fn: () => AnyResourceEditor) {
    $effect(() => {
      this._editor = fn();
      return () => {
        this._editor = undefined;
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
