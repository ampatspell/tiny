import { error } from '@sveltejs/kit';
import { command, getRequestEvent, query } from '$app/server';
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

/** Saves a message, as edited, and refreshes it and the list. */
export const saveMessage = command(v.object({ id: v.string(), message: v.string() }), async ({ id, message }) => {
  await database().updateTable('messages').set({ message }).where('id', '=', id).execute();
  await Promise.all([getMessage(id).refresh(), getMessages().refresh()]);
});

/** Deletes a message, and refreshes the list. */
export const deleteMessage = command(v.object({ id: v.string() }), async ({ id }) => {
  await database().deleteFrom('messages').where('id', '=', id).execute();
  await getMessages().refresh();
});
