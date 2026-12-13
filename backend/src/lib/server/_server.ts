// Throws if imported on the client
import '$app/server';
import { server as module } from 'virtual:tiny/server';
// `Tiny.Server`, which the app's `src/tiny/tiny.d.ts` fills in
import type {} from '../index';

/** The app's `src/tiny/server.ts`, all its exports, or none: for server code only. */
export const server = module as Tiny.Server;
