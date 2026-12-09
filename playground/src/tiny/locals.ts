import { getRequestEvent } from '$app/server';

/** The app's database, for the current request: call it inside a remote function. */
export const getDatabase = () => getRequestEvent().locals.database.db;
