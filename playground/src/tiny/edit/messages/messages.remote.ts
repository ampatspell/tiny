import { error } from '@sveltejs/kit';
import { getRequestEvent, query } from '$app/server';
import * as v from 'valibot';

/** A message, as its editor edits it. */
export type Message = {
  id: string;
  message: string;
};

/** A message in the sidebar's list. */
export type MessageSummary = {
  id: string;
  message: string;
};

const database = () => getRequestEvent().locals.database.db;

/** All messages, for the sidebar. */
export const getMessages = query(async (): Promise<MessageSummary[]> => {
  return await database().selectFrom('messages').select(['id', 'message']).orderBy('id').execute();
});

/** One message, for its editor. */
export const getMessage = query(v.string(), async (id): Promise<Message> => {
  const message = await database()
    .selectFrom('messages')
    .select(['id', 'message'])
    .where('id', '=', id)
    .executeTakeFirst();
  if (!message) {
    error(404, 'Not found');
  }
  return message;
});
