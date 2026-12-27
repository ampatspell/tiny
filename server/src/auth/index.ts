// Auth: signing up, in and out with email and password, as JWTs. Where a token is kept (a cookie, …) is up to the caller.
import { jwtVerify, SignJWT } from 'jose';
import { sql } from 'kysely';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseService } from '../database/index.js';
import type { DB } from '../database/schema.js';
import { serverTablesOf } from '../database/sql.js';
import { createId } from '../id.js';
import type { AddUserOptions, User, UsersService } from '../users/index.js';
import { createAttempts, TooManyAttemptsError } from './attempts.js';

export { TooManyAttemptsError };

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
  /** Called with a session's id once it's signed out of. */
  onDidSignOut?: (sessionId: string) => void;
};

/** Where signing in or up is tried from. */
export type AttemptOptions = {
  /** The client's IP address, which attempts are limited by. Without it, they're only limited by email. */
  address?: string;
};

/** An email and password to sign in with, and where from. */
export type SignInOptions = AttemptOptions & {
  email: string;
  password: string;
};

export type SignUpOptions<R extends string = string> = AddUserOptions<R> & AttemptOptions;

/** A signed-in user and their token. `R`: the app's roles. */
export type Session<R extends string = string> = {
  user: User<R>;
  /**
   * The JWT: the user's id as its `sub`, and the session's id as its `jti`. `verify` reads the user as they are now.
   */
  token: string;
  /** When `token` stops being valid. */
  expires: Date;
};

/** A valid token's user, as they are now, and its session. `R`: the app's roles. */
export type VerifiedToken<R extends string = string> = {
  user: User<R>;
  /** The id of the session the token is of: one for each time the user signed in. */
  sessionId: string;
};

/** When a token made now stops being valid. */
const expiresFromNow = () => {
  return new Date(Date.now() + EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000);
};

/** `date` as SQLite writes its timestamps (UTC `YYYY-MM-DD HH:MM:SS`). */
const toTimestamp = (date: Date) => {
  return sql<string>`datetime(${Math.floor(date.getTime() / 1000)}, 'unixepoch')`;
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

/** The auth service. `R`: the app's roles. */
export type AuthService<R extends string = string> = {
  /**
   * Adds a user and signs them in: the first one an `admin`, as the users service's `addUser`. Rejects as `addUser`,
   * and with `TooManyAttemptsError` if `address` has signed up, or tried to, too often.
   */
  signUp: (options: SignUpOptions<R>) => Promise<Session<R>>;
  /**
   * Signs a user in, if `password` is theirs; else `undefined`. Rejects with `TooManyAttemptsError`, whatever the
   * password, if it was tried too often with others: with this email, from this `address`, or both.
   */
  signIn: (options: SignInOptions) => Promise<Session<R> | undefined>;
  /**
   * Signs out of `token`'s session: neither it nor any copy of it is valid from then on. The user's other sessions
   * stay. Does nothing if it isn't valid.
   */
  signOut: (token: string) => Promise<void>;
  /** The user `token` is for, if it is valid, not signed out of, and they still exist; else `undefined`. */
  verify: (token: string) => Promise<User<R> | undefined>;
  /** As `verify`, with the id of `token`'s session. */
  verifyToken: (token: string) => Promise<VerifiedToken<R> | undefined>;
};

/** The auth service, over the database service (migrated: the server's `user_sessions` table) and the users service. */
export const createAuth = <T extends DB, R extends string>(
  database: DatabaseService<T>,
  users: UsersService<R>,
  options: AuthOptions,
): AuthService<R> => {
  const secret = readSecret(options.directory);
  const db = serverTablesOf(database);
  const attempts = createAttempts();

  const createToken = async (user: User<R>, sessionId: string, expires: Date): Promise<Session<R>> => {
    const token = await new SignJWT()
      .setProtectedHeader({ alg: ALGORITHM })
      .setIssuer(ISSUER)
      .setSubject(user.id)
      .setJti(sessionId)
      .setIssuedAt()
      .setExpirationTime(expires)
      .sign(secret);
    return { user, token, expires };
  };

  const createSession = async (user: User<R>) => {
    const id = createId();
    const expires = expiresFromNow();
    // Those whose tokens are no longer valid, whoever's they are
    await db.deleteFrom('userSessions').where('expiresAt', '<', toTimestamp(new Date())).execute();
    await db
      .insertInto('userSessions')
      .values({ id, userId: user.id, expiresAt: toTimestamp(expires) })
      .execute();
    return createToken(user, id, expires);
  };

  const verifyToken = async (token: string): Promise<VerifiedToken<R> | undefined> => {
    let payload;
    try {
      ({ payload } = await jwtVerify(token, secret, { algorithms: [ALGORITHM], issuer: ISSUER }));
    } catch {
      // Expired, tampered with, or not a token
      return undefined;
    }
    const { sub: userId, jti: sessionId } = payload;
    if (!userId || !sessionId) {
      return undefined;
    }
    const session = await db
      .selectFrom('userSessions')
      .select('id')
      .where('id', '=', sessionId)
      .where('userId', '=', userId)
      .executeTakeFirst();
    if (!session) {
      // Signed out, or their password was changed
      return undefined;
    }
    const user = await users.getUser(userId);
    if (!user) {
      return undefined;
    }
    return { user, sessionId };
  };

  const verify = async (token: string) => {
    const verified = await verifyToken(token);
    return verified?.user;
  };

  const signUp = async ({ address, ...options }: SignUpOptions<R>) => {
    attempts.signUp({ address });
    const user = await users.addUser(options);
    return createSession(user);
  };

  const signIn = async ({ email, password, address }: SignInOptions) => {
    const succeed = attempts.signIn({ email, address });
    const user = await users.authenticate(email, password);
    if (!user) {
      return undefined;
    }
    succeed();
    return createSession(user);
  };

  const signOut = async (token: string) => {
    const verified = await verifyToken(token);
    if (!verified) {
      return;
    }
    const { sessionId } = verified;
    await db.deleteFrom('userSessions').where('id', '=', sessionId).execute();
    options.onDidSignOut?.(sessionId);
  };

  return {
    signUp,
    signIn,
    signOut,
    verify,
    verifyToken,
  };
};
