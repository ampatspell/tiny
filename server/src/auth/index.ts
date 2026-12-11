// Auth: signing up, in and out with email and password, as JWTs. Where a token is kept (a cookie, …) is up to the caller.
import { jwtVerify, SignJWT } from 'jose';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AddUserOptions, User, UsersService } from '../users/index.js';

/** The signing secret's file in `directory`. */
export const secretFile = (directory: string) => {
  return path.join(directory, 'secret');
};

const ALGORITHM = 'HS256';
const SECRET_LENGTH = 32;
const ISSUER = 'tiny';

/** How long a token is valid. */
const EXPIRES_IN_DAYS = 30;

export type AuthOptions = {
  /**
   * Absolute path of the directory with the signing secret (e.g. `<app>/.tiny`): its `secret` file, created with a
   * random one if there is none.
   */
  directory: string;
};

export type SignInOptions = {
  email: string;
  password: string;
};

/** A signed-in user and their token. `R`: the app's roles. */
export type Session<R extends string = string> = {
  user: User<R>;
  /**
   * The JWT: the user's id as its `sub` and their role as its `role`, as they were when it was made. `verify` reads the
   * user as they are now.
   */
  token: string;
  /** When `token` stops being valid. */
  expires: Date;
};

/** A valid token's user, as they are now, and the role it was made with. `R`: the app's roles. */
export type VerifiedToken<R extends string = string> = {
  user: User<R>;
  /** The role the token was made with: `user`'s then, which may not be theirs now. */
  role: string | undefined;
};

/** The secret in `directory`'s `secret` file, written with a random one first if there is none. */
const readSecret = (directory: string) => {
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
};

/** The auth service, over the users service. */
export const createAuth = <R extends string>(users: UsersService<R>, options: AuthOptions) => {
  const secret = readSecret(options.directory);

  const createSession = async (user: User<R>): Promise<Session<R>> => {
    const expires = new Date(Date.now() + EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000);
    const token = await new SignJWT({ role: user.role })
      .setProtectedHeader({ alg: ALGORITHM })
      .setIssuer(ISSUER)
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime(expires)
      .sign(secret);
    return { user, token, expires };
  };

  const verifyToken = async (token: string): Promise<VerifiedToken<R> | undefined> => {
    let payload;
    try {
      ({ payload } = await jwtVerify(token, secret, { algorithms: [ALGORITHM], issuer: ISSUER }));
    } catch {
      // Expired, tampered with, or not a token
      return undefined;
    }
    if (!payload.sub) {
      return undefined;
    }
    const user = await users.getUser(payload.sub);
    if (!user) {
      return undefined;
    }
    const role = typeof payload.role === 'string' ? payload.role : undefined;
    return { user, role };
  };

  const verify = async (token: string) => {
    const verified = await verifyToken(token);
    return verified?.user;
  };

  const signUp = async (options: AddUserOptions<R>) => {
    const user = await users.addUser(options);
    return createSession(user);
  };

  const signIn = async ({ email, password }: SignInOptions) => {
    const user = await users.authenticate(email, password);
    if (!user) {
      return undefined;
    }
    return createSession(user);
  };

  const signOut = async (token: string) => {
    void token;
    // Nothing stored to forget yet
  };

  const renew = async (token: string) => {
    const user = await verify(token);
    if (!user) {
      return undefined;
    }
    return createSession(user);
  };

  return {
    /**
     * Adds a user and signs them in: the first one an `admin`, as the users service's `addUser`. Rejects as
     * `addUser`.
     */
    signUp,

    /** Signs a user in, if `password` is theirs; else `undefined`. */
    signIn,

    /**
     * Signs out of `token`. Tokens aren't stored, so this does nothing yet: forgetting the token (clearing its cookie)
     * signs out.
     */
    signOut,

    /** The user `token` is for, if it is valid and they still exist; else `undefined`. */
    verify,

    /**
     * As `verify`, with the role `token` was made with too (`undefined` for a token made without one), which may no
     * longer be the user's.
     */
    verifyToken,

    /**
     * Signs the user `token` is for in again: a new token, valid from now, if `token` is valid and they still exist;
     * else `undefined`.
     */
    renew,
  };
};

/** `R`: the app's roles. */
export type AuthService<R extends string = string> = ReturnType<typeof createAuth<R>>;
