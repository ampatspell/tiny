import os from 'node:os';
import { command, query } from '$app/server';

// Server-side state, shared by all clients (in-memory, resets on restart).
let pings = 0;

/** Facts only the server knows. */
export const getServerInfo = query(async () => ({
  node: process.version,
  platform: `${os.platform()} ${os.arch()}`,
  uptime: Math.round(process.uptime()),
  time: new Date().toISOString(),
  pings,
}));

/** Mutates server state, then refreshes `getServerInfo` in the same response (single-flight). */
export const ping = command(async () => {
  pings += 1;
  await getServerInfo().refresh();
  return pings;
});
