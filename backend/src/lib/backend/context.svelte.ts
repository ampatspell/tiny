import { createContext } from 'svelte';
import { createItem, type NavigationItemOptions } from './navigation/model.svelte';
import { getter, options, type OptionsInput } from '#lib/utils/options.svelte.js';
import { usePreview } from '#lib/preview/model.svelte.js';

const [get, set] = createContext<Backend>();

export const setBackend = (opts: OptionsInput<BackendOptions>) => {
  return set(createBackend(opts));
};
export const useBackend = () => {
  return get();
};

export type BackendOptions = {
  items: OptionsInput<NavigationItemOptions>[];
};

const createBackend = (_opts: OptionsInput<BackendOptions>) => {
  const opts = options(_opts);

  const items = $derived(opts.items.map((section) => createItem(section)));

  const item = $derived.by(() => {
    const section = items.find((section) => section.isCurrent);
    if (!section) {
      throw new Error('There is no current backend section for the route');
    }
    return section;
  });

  const preview = usePreview();

  return options(
    {
      items: getter(() => items),
      item: getter(() => item),
      preview,
    },
    {
      name: 'Backend',
    },
  );
};

export type Backend = ReturnType<typeof createBackend>;
