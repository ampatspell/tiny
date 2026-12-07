import { adminBase } from 'virtual:kitbase/client';

export { adminBase };

/** Absolute href for an admin path, wherever the admin is mounted. */
export const adminHref = (path = '') => `${adminBase}/${path.replace(/^\/+/, '')}`.replace(/\/$/, '') || '/';
