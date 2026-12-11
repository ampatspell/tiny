import { getRandomValues } from 'node:crypto';

/** Runs `cb` and returns its result: a value that takes a few statements, without a `let` or a nested ternary. */
export const run = <T>(cb: () => T) => {
  return cb();
};

/**
 * Runs `cb` now, then again `minutes` after each run ends, in the background: runs never overlap, and the timer
 * doesn't keep the process alive. `cb` handles its own errors: one it throws stops the repeating.
 */
export const repeat = (cb: () => Promise<void>, minutes: number) => {
  const next = async () => {
    await cb();
    setTimeout(
      () => {
        void next();
      },
      minutes * 60 * 1000,
    ).unref();
  };
  void next();
};

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const LENGTH = 20;
/** Bytes at or above this would favor the first letters of the alphabet: drawn again. */
const MAX = 256 - (256 % ALPHABET.length);

/**
 * A random 20-character id of letters and digits, as Firestore's auto ids
 * (`GZzHgqNYEZMNPaZq8xi1`): about 119 bits, so ids don't collide in practice.
 */
export const createId = () => {
  let id = '';
  while (id.length < LENGTH) {
    for (const byte of getRandomValues(new Uint8Array(LENGTH * 2))) {
      if (byte < MAX) {
        id += ALPHABET[byte % ALPHABET.length];
      }
      if (id.length === LENGTH) {
        break;
      }
    }
  }
  return id;
};
