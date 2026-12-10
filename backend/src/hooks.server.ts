// Standalone backend only: when embedded, the host app's hooks.server (its own, or one
// provided by `@ampatspell/tiny-vite`) calls `createTiny()` instead.
import { createTiny } from '#lib/server/index.js';

const tiny = await createTiny();

export const handle = tiny.handle;
export const handleError = tiny.handleError;
