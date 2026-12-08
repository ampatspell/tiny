import { outro } from '@clack/prompts';
import { openAppDatabase, withApp } from '../app.js';

/** Runs the app's pending migrations, as the app does when it starts. */
export async function migrate() {
  await withApp(async (vite) => {
    const database = await openAppDatabase(vite);
    await database.close();
  });
  outro('Migrated');
}
