import { getRequestEvent } from '$app/server';

/** The app's database, for the current request: call it inside a remote function. */
export const getDatabase = () => {
  return getRequestEvent().locals.database.db;
};

/** The app's files, for the current request: call it inside a remote function. */
export const getFiles = () => {
  return getRequestEvent().locals.files;
};
