import type { ResolvedPathname } from '$app/types';
import { createContext } from 'svelte';
import { options, type OptionsInput } from './utils/options.svelte';
import { setFiles } from './files.svelte';
import type { Any } from './utils/utils';

type ValidateFunction = Any;

export type CreateTinyOptions = {
  guard?: ValidateFunction | undefined;
  files: {
    resolve: (opts: { id: string; variant: Tiny.Thumbnail }) => ResolvedPathname;
  };
};

const createTiny = (_opts: OptionsInput<CreateTinyOptions>) => {
  // TODO: broadcast
  // setBroadcastChannel();

  return options(
    {
      validate: _opts.guard,
      files: _opts.files,
    },
    { name: 'Tiny' },
  );
};

export type TinyContext = ReturnType<typeof createTiny>;

const [get, set] = createContext<TinyContext>();

export const setTiny = (...args: Parameters<typeof createTiny>) => {
  set(createTiny(...args));
  setFiles();
};

export const useTiny = () => {
  return get();
};
