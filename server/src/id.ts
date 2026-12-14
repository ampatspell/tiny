// No Node modules: the browser loads it too, as `@ampatspell/tiny-server/id`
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
    for (const byte of crypto.getRandomValues(new Uint8Array(LENGTH * 2))) {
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
