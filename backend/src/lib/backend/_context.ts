import { createContext } from 'svelte';
import type { Backend } from './context.svelte';

// Apart from what creates the backend, which imports the app's resources: markdown, which an email may render, only asks
// whether it's in the admin, and importing those from there would be a cycle, through the emails resource

const [get, set, has] = createContext<Backend>();

export { get, set };

/** Whether this is in the admin, whose `_admin/+layout.svelte` sets the backend. */
export const isBackend = () => {
  return has();
};
