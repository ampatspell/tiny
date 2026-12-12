import type { Component, ComponentProps } from 'svelte';
import type { Any } from '#lib/utils/utils.js';

/** One of the app's emails: its component, and sample props to show it with. */
export type Email<C extends Component<Any> = Component<Any>> = {
  /** Renders the email: its subject as a `<title>` in `<svelte:head>`, its body as the rest. */
  component: C;
  /** Demo props for the component, for showing the email without sending it. */
  sample: ComponentProps<C>;
};

/** Defines an email: its name, and its component with sample props checked against the component's. */
const email = <const N extends string, C extends Component<Any>>(name: N, options: Email<C>) => {
  return { name, ...options };
};

/** An email as `email()` defines it: its name, component and sample props. */
export type EmailDefinition = ReturnType<typeof email>;

/**
 * The app's emails, by name: each a Svelte component, and sample props it is shown with. The default export of
 * `src/tiny/emails.ts`:
 *
 *   import welcome from './emails/welcome.svelte';
 *
 *   export default defineEmails(({ email }) => [
 *     email('welcome', { component: welcome, sample: { name: 'Zeeba', url: 'https://example.com' } }),
 *   ]);
 *
 * `tiny scaffolds bootstrap` sets it up: copies the playground's, and registers it, so `emails` from
 * `@ampatspell/tiny/server` is typed with each email's props. Without it, the app has none.
 */
export const defineEmails = <const E extends EmailDefinition>(cb: (builders: { email: typeof email }) => E[]) => {
  const emails: Record<string, EmailDefinition> = {};
  for (const definition of cb({ email })) {
    if (definition.name in emails) {
      throw new Error(`[tiny] Email '${definition.name}' is defined more than once`);
    }
    emails[definition.name] = definition;
  }
  return emails as { [D in E as D['name']]: D };
};
