// Auth: signing up, in and out with email and password, as JWTs. Where a token is kept (a cookie, …) is up to the caller.
import { jwtVerify, SignJWT } from 'jose';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AddUserOptions, User, UsersService } from '../users/index.js';

/** The signing secret's file in `directory`. */
export function secretFile(directory: string) {
  return path.join(directory, 'secret');
}

const ALGORITHM = 'HS256';
const SECRET_LENGTH = 32;
const ISSUER = 'tiny';

/** How long a token is valid. */
const EXPIRES_IN_DAYS = 30;

export interface AuthOptions {
  /**
   * Absolute path of the directory with the signing secret (e.g. `<app>/.tiny`): its `secret` file, created with a
   * random one if there is none.
   */
  directory: string;
}

export interface SignInOptions {
  email: string;
  password: string;
}

/** A signed-in user and their token. `R`: the app's roles. */
export interface Session<R extends string = string> {
  user: User<R>;
  /** The JWT: the user's id as its `sub`. */
  token: string;
  /** When `token` stops being valid. */
  expires: Date;
}

/** `R`: the app's roles. */
export interface AuthService<R extends string = string> {
  /** Adds a user and signs them in. Rejects as the users service's `addUser`. */
  signUp(options: AddUserOptions<R>): Promise<Session<R>>;
  /** Signs a user in, if `password` is theirs; else `undefined`. */
  signIn(options: SignInOptions): Promise<Session<R> | undefined>;
  /**
   * Signs out of `token`. Tokens aren't stored, so this does nothing yet: forgetting the token (clearing its cookie)
   * signs out.
   */
  signOut(token: string): Promise<void>;
  /** The user `token` is for, if it is valid and they still exist; else `undefined`. */
  verify(token: string): Promise<User<R> | undefined>;
  /**
   * Signs the user `token` is for in again: a new token, valid from now, if `token` is valid and they still exist;
   * else `undefined`.
   */
  renew(token: string): Promise<Session<R> | undefined>;
}

/** The secret in `directory`'s `secret` file, written with a random one first if there is none. */
function readSecret(directory: string) {
  const file = secretFile(directory);
  try {
    // Only if there is none: another process may have just written it
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(file, randomBytes(SECRET_LENGTH).toString('base64'), { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
      throw error;
    }
  }
  return Buffer.from(fs.readFileSync(file, 'utf8').trim(), 'base64');
}

/** The auth service, over the users service. */
export function createAuth<R extends string>(users: UsersService<R>, options: AuthOptions): AuthService<R> {
  const secret = readSecret(options.directory);

  const createSession = async (user: User<R>): Promise<Session<R>> => {
    const expires = new Date(Date.now() + EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000);
    const token = await new SignJWT()
      .setProtectedHeader({ alg: ALGORITHM })
      .setIssuer(ISSUER)
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime(expires)
      .sign(secret);
    return { user, token, expires };
  };

  const verify = async (token: string) => {
    let subject;
    try {
      const { payload } = await jwtVerify(token, secret, { algorithms: [ALGORITHM], issuer: ISSUER });
      subject = payload.sub;
    } catch {
      // Expired, tampered with, or not a token
      return undefined;
    }
    if (!subject) {
      return undefined;
    }
    return users.getUser(subject);
  };

  return {
    async signUp(options) {
      const user = await users.addUser(options);
      return createSession(user);
    },

    async signIn({ email, password }) {
      const user = await users.authenticate(email, password);
      if (!user) {
        return undefined;
      }
      return createSession(user);
    },

    async signOut() {
      // Nothing stored to forget yet
    },

    verify,

    async renew(token) {
      const user = await verify(token);
      if (!user) {
        return undefined;
      }
      return createSession(user);
    },
  };
}
