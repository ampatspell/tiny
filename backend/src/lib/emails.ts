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
 * The app's emails, by name: each a Svelte component, and sample props it is shown with, by its key. The default
 * export of `src/tiny/emails.ts`:
 *
 *   import { defineEmails, email } from '@ampatspell/tiny/emails';
 *   import welcome from './emails/welcome.svelte';
 *
 *   export default defineEmails(() => ({
 *     welcome: email({ component: welcome, sample: { name: 'Zeeba', url: 'https://example.com' } }),
 *   }));
 *
 * `tiny generate bootstrap` sets it up: copies the CLI's template, and registers it, so `emails` from
 * `@ampatspell/tiny/server` is typed with each email's props. Without it, the app has none.
 */
export const defineEmails = <E extends Record<string, EmailDefinition>>(cb: () => E) => {
  return cb();
};
