import { embedded as isEmbedded } from 'virtual:tiny/backend';

/** `true` when the backend is mounted inside a host app, `false` when it runs standalone. */
export const embedded: boolean = isEmbedded;
