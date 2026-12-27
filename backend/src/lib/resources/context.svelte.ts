import { createContext } from 'svelte';
import type { AnyResourceEditor, AnyResourceList } from './define';
import { asEnabled } from '#lib/utils/action.svelte.js';
import { Model } from '#lib/utils/models.js';

class Resources extends Model {
  private _list = $state.raw<AnyResourceList>();
  private _editor = $state.raw<AnyResourceEditor>();

  // An editor without a public page of its own, such as a daily photo's, has its list's
  private readonly frontend = $derived(this._editor?.frontend ?? this._list?.frontend);

  readonly path = $derived(asEnabled(this.frontend)?.action);

  list(fn: () => AnyResourceList) {
    $effect(() => {
      this._list = fn();
      return () => {
        this._list = undefined;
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

const createResources = () => {
  return new Resources();
};

const [get, set] = createContext<Resources>();

export const setResources = () => {
  return set(createResources());
};

export const useResources = () => {
  return get();
};
