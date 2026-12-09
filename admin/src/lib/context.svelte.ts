import { createContext } from 'svelte';
import { options, type OptionsInput } from './utils/options.svelte';
import type { Any } from './utils/utils';

type ValidateFunction = Any;

export type CreateTinyOptions = {
  guard?: ValidateFunction | undefined;
};

const createTiny = (_opts: OptionsInput<CreateTinyOptions>) => {
  // TODO: broadcast
  // setBroadcastChannel();

  return options(
    {
      validate: _opts.guard,
    },
    { name: 'Tiny' },
  );
};

export type TinyContext = ReturnType<typeof createTiny>;

const [get, set] = createContext<TinyContext>();

export const setTiny = (...args: Parameters<typeof createTiny>) => {
  set(createTiny(...args));
};

export const useTiny = () => {
  return get();
};
