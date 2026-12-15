// Standalone backend only: when embedded, the host app's hooks.client (its own, or one provided by
// `@ampatspell/tiny-vite`) exports `handleError` instead.
export { handleError } from '#lib/client/index.js';
