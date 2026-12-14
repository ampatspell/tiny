import { command } from '$app/server';
import * as v from 'valibot';
import { assertUser, getEvents } from '../server';

/**
 * Tells every browser connected to the events that an editor saved, so they refresh: `did-save`, broadcast, with the
 * tab that saved, which doesn't. Rejects with a 401 if no one is signed in.
 */
export const didSave = command(v.object({ tab: v.string() }), async ({ tab }) => {
  await assertUser();
  getEvents().broadcast('did-save', { tab });
});
