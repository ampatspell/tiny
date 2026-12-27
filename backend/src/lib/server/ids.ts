import { error } from '@sveltejs/kit';
import { getRequestEvent } from '$app/server';
import type { DatabaseService } from '@ampatspell/tiny-server';
import type { TinyDB } from './index';
import { ErrorCode } from '#lib/errors.js';
import type { Any } from '#lib/utils/utils.js';

/**
 * Rejects with a 409, code `ErrorCode.idTaken`, if `table` has a row `id` already: "Add" was pressed again after the
 * item was added, but the reply got lost. "Add new" then says so, and the list shows the item. Before the insert, as a
 * permalink or an email that's taken, by the same row, would fail it first:
 *
 *   await assertNewId('posts', id);
 *   await getDatabase().insertInto('posts').values({ ...values, id }).execute();
 */
export const assertNewId = async (table: keyof TinyDB & string, id: string) => {
  const { database } = getRequestEvent().locals;
  // Any table: Kysely can't tell that each has an `id`
  const db = database.db as unknown as DatabaseService<Any>['db'];
  const row = await db.selectFrom(table).select('id').where('id', '=', id).executeTakeFirst();
  if (row) {
    error(409, 'Id is already used', { code: ErrorCode.idTaken, reason: 'This was already added.' });
  }
};
