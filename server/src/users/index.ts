import { type Kysely, type Selectable, type Updateable } from 'kysely';
import { currentTimestamp, type DatabaseService } from '../database/index.js';
import type { DB } from '../database/schema.js';
import { createId } from '../id.js';
import { hashPassword, verifyPassword } from './password.js';

export { hashPassword, verifyPassword };

/** A user, without the password hash. */
export interface User {
  id: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface AddUserOptions {
  email: string;
  password: string;
}

export interface UpdateUserOptions {
  email?: string;
  password?: string;
}

/** Thrown when an email is already used by another user (regardless of case). */
export class EmailTakenError extends Error {
  constructor(readonly email: string) {
    super(`[tiny] Email "${email}" is already used`);
    this.name = 'EmailTakenError';
  }
}

export interface UsersService {
  /** Adds a user. Rejects with `EmailTakenError` if the email is used. */
  addUser(options: AddUserOptions): Promise<User>;
  /** The user with `id`, if any. */
  getUser(id: string): Promise<User | undefined>;
  /** The user with `email` (regardless of case), if any. */
  getUserByEmail(email: string): Promise<User | undefined>;
  /** All users, oldest first. */
  listUsers(): Promise<User[]>;
  /** Changes a user's email or password. Resolves to the user, or `undefined` if there is none. */
  updateUser(id: string, options: UpdateUserOptions): Promise<User | undefined>;
  /** Deletes a user. Resolves to whether there was one. */
  deleteUser(id: string): Promise<boolean>;
  /** The user with `email` if `password` is theirs, else `undefined`. */
  authenticate(email: string, password: string): Promise<User | undefined>;
}

const columns = ['id', 'email', 'createdAt', 'updatedAt'] as const;

function toUser(row: Pick<Selectable<DB['users']>, (typeof columns)[number]>): User {
  return { id: row.id, email: row.email, createdAt: row.createdAt, updatedAt: row.updatedAt };
}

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
export function createUsers<T extends DB>(database: DatabaseService<T>): UsersService {
  // Only the server's tables are used, which `T` extends; Kysely's types are invariant, so it
  // doesn't take a `Kysely<T>` as a `Kysely<DB>` by itself
  const db = database.db as unknown as Kysely<DB>;
  const dummyHash = hashPassword(createId());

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
    async addUser(options) {
      const email = normalizeEmail(options.email);
      const passwordHash = await hashPassword(checkPassword(options.password));
      const row = await withEmailTaken(email, () =>
        db
          .insertInto('users')
          .values({ id: createId(), email, passwordHash })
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
      const values: Pick<Updateable<DB['users']>, 'email' | 'passwordHash'> = {};
      if (options.email !== undefined) {
        values.email = normalizeEmail(options.email);
      }
      if (options.password !== undefined) {
        values.passwordHash = await hashPassword(checkPassword(options.password));
      }
      if (!values.email && !values.passwordHash) {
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
      return row && toUser(row);
    },

    async deleteUser(id) {
      const result = await db.deleteFrom('users').where('id', '=', id).executeTakeFirst();
      return result.numDeletedRows > 0n;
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
  };
}
