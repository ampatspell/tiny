import type { Component, ComponentProps } from 'svelte';
import type { Any } from '#lib/utils/utils.js';

/** One of the app's emails: its component, and sample props to show it with. */
export type Email<C extends Component<Any> = Component<Any>> = {
  /** Renders the email: its subject as a `<title>` in `<svelte:head>`, its body as the rest. */
  component: C;
  /** Demo props for the component, for showing the email without sending it. */
  sample: ComponentProps<C>;
};

/** Defines an email: its component, with sample props checked against the component's. */
export const email = <C extends Component<Any>>(options: Email<C>) => {
  return options;
};

/** An email as `email()` defines it: its component and sample props. */
export type EmailDefinition = ReturnType<typeof email>;

/**
 * The app's emails, by name: each a Svelte component, and sample props it is shown with, by its key. `emails` of
 * `defineTiny()` in `src/tiny/config.ts`:
 *
 *   import { defineEmails, email } from '@ampatspell/tiny/emails';
 *   import Welcome from './emails/welcome.svelte';
 *
 *   emails: defineEmails(() => ({
 *     welcome: email({ component: Welcome, sample: { name: 'Zeeba', url: 'https://example.com' } }),
 *   })),
 *
 * `emails` from `@ampatspell/tiny/server` is typed with each email's props, once `src/tiny/tiny.d.ts` registers the
 * config. Without it, the app has none. They're rendered on the server only: in the browser, the plugin loads their
 * components, those in `src/tiny/emails`, as empty ones.
 */
export const defineEmails = <E extends Record<string, EmailDefinition>>(cb: () => E) => {
  return cb();
};
