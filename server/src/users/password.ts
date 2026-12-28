import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

/** scrypt cost parameters, stored with each hash so they can be raised later. */
const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

const derive = (password: string, salt: Buffer, options: ScryptOptions) => {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, options, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
};

/** Hashes `password` with a random salt: `scrypt$<N>$<r>$<p>$<salt>$<key>` (base64). */
export const hashPassword = async (password: string) => {
  const salt = randomBytes(SALT_LENGTH);
  const key = await derive(password, salt, { N, r: R, p: P });
  return ['scrypt', N, R, P, salt.toString('base64'), key.toString('base64')].join('$');
};

/** Whether `value` is a hash from `hashPassword`, for logs to leave it out. */
export const isPasswordHash = (value: string) => {
  return /^scrypt\$\d+\$\d+\$\d+\$/.test(value);
};

/** Whether `password` matches `hash` (from `hashPassword`), compared in constant time. */
export const verifyPassword = async (password: string, hash: string) => {
  const [algorithm, n, r, p, salt, key] = hash.split('$');
  if (algorithm !== 'scrypt' || !salt || !key) {
    return false;
  }
  const expected = Buffer.from(key, 'base64');
  const actual = await derive(password, Buffer.from(salt, 'base64'), {
    N: Number(n),
    r: Number(r),
    p: Number(p),
  });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
};
