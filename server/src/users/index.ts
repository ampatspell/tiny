import { sql, type Kysely, type Selectable, type Updateable } from 'kysely';
import { currentTimestamp, type DatabaseService } from '../database/index.js';
import type { DB } from '../database/schema.js';
import { createId } from '../id.js';
import { hashPassword, verifyPassword } from './password.js';

export { hashPassword, verifyPassword };

/** A new user's role, unless given another: also the column's default. */
export const DEFAULT_ROLE = 'visitor';

/** The roles every app has; an app can add more (`UsersOptions.roles`). */
export const defaultRoles = [DEFAULT_ROLE, 'admin'] as const;

/** One of the roles every app has. */
export type DefaultRole = (typeof defaultRoles)[number];

/** A user, without the password hash. `R`: their role, one of the app's. */
export interface User<R extends string = string> {
  id: string;
  email: string;
  role: R;
  createdAt: string;
  updatedAt: string;
}

export interface AddUserOptions<R extends string = string> {
  email: string;
  password: string;
  /** @default 'visitor' */
  role?: R;
}

export interface UpdateUserOptions<R extends string = string> {
  email?: string;
  password?: string;
  role?: R;
}

export interface UsersOptions<R extends string = string> {
  /** All roles a user can have: `defaultRoles` and the app's own. @default defaultRoles */
  roles?: readonly R[];
}

/** Thrown when an email is already used by another user (regardless of case). */
export class EmailTakenError extends Error {
  constructor(readonly email: string) {
    super(`[tiny] Email "${email}" is already used`);
    this.name = 'EmailTakenError';
  }
}

/** `R`: the app's roles. */
export interface UsersService<R extends string = string> {
  /** All roles a user can have. */
  roles: readonly R[];
  /** Whether `value` is one of `roles`. */
  isRole(value: unknown): value is R;
  /**
   * Adds a user: the first one an `admin`, whatever their `role`. Rejects with `EmailTakenError` if the email is used,
   * and if the role isn't one of `roles`.
   */
  addUser(options: AddUserOptions<R>): Promise<User<R>>;
  /** The user with `id`, if any. */
  getUser(id: string): Promise<User<R> | undefined>;
  /** The user with `email` (regardless of case), if any. */
  getUserByEmail(email: string): Promise<User<R> | undefined>;
  /** All users, oldest first. */
  listUsers(): Promise<User<R>[]>;
  /**
   * Changes a user's email, password or role. Resolves to the user, or `undefined` if there is none. Rejects as
   * `addUser`.
   */
  updateUser(id: string, options: UpdateUserOptions<R>): Promise<User<R> | undefined>;
  /** Deletes a user. Resolves to whether there was one. */
  deleteUser(id: string): Promise<boolean>;
  /** The user with `email` if `password` is theirs, else `undefined`. */
  authenticate(email: string, password: string): Promise<User<R> | undefined>;
  /**
   * Calls `listener` with a user's id after they are changed (`updateUser`) or deleted (`deleteUser`), in this process.
   * Returns a function that stops calling it.
   */
  onDidChange(listener: (id: string) => void): () => void;
}

const columns = ['id', 'email', 'role', 'createdAt', 'updatedAt'] as const;

type UserRow = Pick<Selectable<DB['users']>, (typeof columns)[number]>;

function normalizeEmail(email: string) {
  const normalized = email.trim();
  if (!normalized) {
    throw new Error('[tiny] Email is required');
  }
  return normalized;
}

function checkPassword(password: string) {
  if (!password) {
    throw new Error('[tiny] Password is required');
  }
  return password;
}

/** The users service, over the database service (migrated: the server's `users` table). */
export function createUsers<T extends DB, R extends string = string>(
  database: DatabaseService<T>,
  options: UsersOptions<R> = {},
): UsersService<R> {
  // Without the app's roles, `R` is its default: any string
  const roles = options.roles ?? (defaultRoles as readonly string[] as readonly R[]);
  for (const role of defaultRoles) {
    if (!(roles as readonly string[]).includes(role)) {
      throw new Error(`[tiny] Roles should include "${role}"`);
    }
  }

  const isRole = (value: unknown): value is R => {
    return roles.includes(value as R);
  };

  const checkRole = (role: R) => {
    if (!isRole(role)) {
      throw new Error(`[tiny] Role "${String(role)}" is not one of ${roles.join(', ')}`);
    }
    return role;
  };

  const toUser = (row: UserRow): User<R> => {
    // Only `addUser` and `updateUser` write it, which check it; a role the app no longer has is still read as is
    const role = row.role as R;
    return { id: row.id, email: row.email, role, createdAt: row.createdAt, updatedAt: row.updatedAt };
  };

  // Only the server's tables are used, which `T` extends; Kysely's types are invariant, so it
  // doesn't take a `Kysely<T>` as a `Kysely<DB>` by itself
  const db = database.db as unknown as Kysely<DB>;
  const dummyHash = hashPassword(createId());

  const listeners = new Set<(id: string) => void>();

  const didChange = (id: string) => {
    for (const listener of listeners) {
      try {
        listener(id);
      } catch (error) {
        console.error('[tiny] A user change listener failed', error);
      }
    }
  };

  const getUser = async (id: string) => {
    const row = await db.selectFrom('users').select(columns).where('id', '=', id).executeTakeFirst();
    return row && toUser(row);
  };

  const withEmailTaken = async <T>(email: string, run: () => Promise<T>) => {
    try {
      return await run();
    } catch (error) {
      if (database.isUniqueViolation(error)) {
        throw new EmailTakenError(email);
      }
      throw error;
    }
  };

  return {
    roles,
    isRole,

    async addUser(options) {
      const email = normalizeEmail(options.email);
      const passwordHash = await hashPassword(checkPassword(options.password));
      const role = options.role === undefined ? DEFAULT_ROLE : checkRole(options.role);
      // The first user is an admin. One statement, so another user can't be added between checking for users and
      // adding this one
      const value = sql<string>`(case when exists (select 1 from users) then ${role} else 'admin' end)`;
      const row = await withEmailTaken(email, () =>
        db
          .insertInto('users')
          .values({ id: createId(), email, passwordHash, role: value })
          .returning(columns)
          .executeTakeFirstOrThrow(),
      );
      return toUser(row);
    },

    getUser,

    async getUserByEmail(email) {
      // `email` is `collate nocase`, so this matches regardless of case
      const row = await db.selectFrom('users').select(columns).where('email', '=', email.trim()).executeTakeFirst();
      return row && toUser(row);
    },

    async listUsers() {
      const rows = await db.selectFrom('users').select(columns).orderBy('createdAt').orderBy('id').execute();
      return rows.map(toUser);
    },

    async updateUser(id, options) {
      const values: Pick<Updateable<DB['users']>, 'email' | 'passwordHash' | 'role'> = {};
      if (options.email !== undefined) {
        values.email = normalizeEmail(options.email);
      }
      if (options.password !== undefined) {
        values.passwordHash = await hashPassword(checkPassword(options.password));
      }
      if (options.role !== undefined) {
        values.role = checkRole(options.role);
      }
      if (!values.email && !values.passwordHash && !values.role) {
        return getUser(id);
      }

      const row = await withEmailTaken(values.email ?? '', () =>
        db
          .updateTable('users')
          .set({ ...values, updatedAt: currentTimestamp() })
          .where('id', '=', id)
          .returning(columns)
          .executeTakeFirst(),
      );
      if (!row) {
        return undefined;
      }
      didChange(id);
      return toUser(row);
    },

    async deleteUser(id) {
      const result = await db.deleteFrom('users').where('id', '=', id).executeTakeFirst();
      const deleted = result.numDeletedRows > 0n;
      if (deleted) {
        didChange(id);
      }
      return deleted;
    },

    async authenticate(email, password) {
      const row = await db
        .selectFrom('users')
        .select([...columns, 'passwordHash'])
        .where('email', '=', email.trim())
        .executeTakeFirst();
      // Hashes even without a user, so the time taken doesn't tell whether the email is used
      const valid = await verifyPassword(password, row?.passwordHash ?? (await dummyHash));
      if (!row || !valid) {
        return undefined;
      }
      return toUser(row);
    },

    onDidChange(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
