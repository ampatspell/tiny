import { MediaQuery } from 'svelte/reactivity';

/**
 * A narrow screen: below this width a split view's sidebar opens over the content from a header button instead of
 * taking up a column. The one place the width is set: components follow it with a class, such as
 * `class={['sidebar', { compact: compact.current }]}`, not an `@media` query of their own. It's `false` on the server,
 * so a page rendered there shows the wide layout until it hydrates (the admin doesn't render on the server).
 */
export const compact = new MediaQuery('max-width: 720px');

/** Whether the system is dark. It's `false` on the server, which doesn't know. */
export const prefersDark = new MediaQuery('prefers-color-scheme: dark');
