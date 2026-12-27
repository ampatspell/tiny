import { Model } from '#lib/utils/models.js';
import { createContext } from 'svelte';

/** The navigation on a narrow screen: a menu that a button in the page's header opens over it. */
class Menu extends Model {
  isOpen = $state(false);

  readonly open = () => {
    this.isOpen = true;
  };

  readonly close = () => {
    this.isOpen = false;
  };
}

const createMenu = () => {
  return new Menu();
};

const [get, set, has] = createContext<Menu>();

export const setMenu = () => {
  return set(createMenu());
};

/** The backend's menu, if this is in it: a header can be on a page without the navigation too. */
export const useMenu = () => {
  if (has()) {
    return get();
  }
};
