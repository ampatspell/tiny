import { browser } from '$app/env';

/**
 * Sets each of `hash`'s values on `window` by its key, to look at in the browser's console, and logs it there, unless
 * `silent`. Does nothing on the server.
 */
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
