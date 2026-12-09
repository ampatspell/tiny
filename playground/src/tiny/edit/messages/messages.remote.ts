import { error } from '@sveltejs/kit';
import { command, getRequestEvent, query, requested } from '$app/server';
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

/** Saves a message, as edited, and refreshes the queries the admin asks for: the message's and the list's. */
export const saveMessage = command(v.object({ id: v.string(), message: v.string() }), async ({ id, message }) => {
  await database().updateTable('messages').set({ message }).where('id', '=', id).execute();
  await Promise.all([requested(getMessage, 1).refreshAll(), requested(getMessages, 1).refreshAll()]);
});
