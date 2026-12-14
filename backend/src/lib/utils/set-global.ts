import { browser } from '$app/env';

export const setGlobal = (hash: { [key: string]: unknown }, silent = false) => {
  if (!browser) {
    return;
  }
  for (const key in hash) {
    const value = hash[key];
    if (!silent) {
      try {
        console.log(`window.${key} = ${value}`);
      } catch {
        console.log(`window.${key} =`, value);
      }
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any)[key] = value;
  }
};
