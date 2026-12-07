// Ambient types for the virtual modules provided by `@tiny/vite`.
// Reference from an app's `src/app.d.ts`:
//   /// <reference types="@tiny/vite/client" />

declare module 'virtual:tiny/client' {
  import type { Component } from 'svelte';

  // widgets may take any props
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type LazyComponent = () => Promise<{ default: Component<any> }>;

  /** Where the admin is mounted: `''` when standalone, e.g. `'/_admin'` when embedded. */
  export const adminBase: string;

  /** `true` when the admin is mounted inside a host app, `false` when it runs standalone. */
  export const embedded: boolean;

  /** Dashboard widgets from `<dir>/widgets/*.svelte`, keyed by root-relative path. */
  export const widgets: Record<string, LazyComponent>;
}
