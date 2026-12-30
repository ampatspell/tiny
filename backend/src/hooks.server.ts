// Standalone backend only: when embedded, the host app's hooks.server (its own, or one
// provided by `@ampatspell/tiny-vite`) calls `getTiny()` instead.
import { getTiny } from '#lib/server/index.js';

const tiny = await getTiny();

export const handle = tiny.handle;
export const handleError = tiny.handleError;
