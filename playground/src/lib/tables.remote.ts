import { getRequestEvent, query } from '$app/server';

/** Names of all tables in the app's SQLite database: the server's, the app's and Kysely's own. */
export const getTables = query(async () => {
  const { locals } = getRequestEvent();
  const tables = await locals.database.db.introspection.getTables({ withInternalKyselyTables: true });
  return tables.map((table) => table.name);
});
