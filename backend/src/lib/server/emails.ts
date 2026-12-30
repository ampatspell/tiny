// Throws if imported on the client
import '$app/server';
import { dev } from '$app/env';
import { logLine } from '@ampatspell/tiny-server';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import juice from 'juice';
import { convert } from 'html-to-text';
import { parseDocument } from 'htmlparser2';
import { filter, findOne, isComment, removeElement, textContent } from 'domutils';
import serialize from 'dom-serializer';
import { getEmails as getModules } from 'virtual:tiny/emails';
import type { Any } from '../utils/utils';
import { text } from './_text';
import { getHooks } from './_server';
// `Tiny.Emails`, which the app's `src/tiny/tiny.d.ts` fills in
import type {} from '../index';

/**
 * The app's emails, by name: the default export of `src/tiny/emails.ts` (`defineEmails()`), or none. Call it inside a
 * function, not at a module's top level, where that file may not have loaded yet.
 */
// Typed explicitly: an inferred type would be fixed to an app's without an `emails.ts` when the package is built
export const getEmails = (): Tiny.Emails => {
  return getModules() as Tiny.Emails;
};

// Parses Svelte's output without its comments, the hydration markers (`<!--[-->`, `<!---->`): nothing hydrates an email
const parse = (html: string) => {
  const document = parseDocument(html);
  filter(isComment, document.children).forEach(removeElement);
  return document;
};

// Characters stay as they are, only `&`, `<`, `>` and quotes are escaped
const toHTML = (document: ReturnType<typeof parse>) => serialize(document, { encodeEntities: 'utf8' });

// The `<title>`'s text, unescaped: the email's subject
const toSubject = (head: ReturnType<typeof parse>) => {
  const title = findOne((element) => element.name === 'title', head.children);
  return title ? textContent(title).trim() : '';
};

const toText = (html: string) => {
  return convert(html, {
    wordwrap: 80,
    selectors: [
      { selector: 'a', options: { hideLinkHrefIfSameAsText: true } },
      { selector: 'h1', options: { uppercase: false } },
      { selector: 'h2', options: { uppercase: false } },
    ],
  });
};

/** An email rendered by `renderEmail`. */
export type RenderedEmail = {
  /** The text of the `<title>` that the component sets in `<svelte:head>`; empty without one. */
  subject: string;
  /** The body, as an HTML document with its CSS inlined. */
  html: string;
  /** The body as plain text. */
  text: string;
};

/**
 * Renders an email component with its props to a subject, an HTML body with its CSS inlined and custom properties
 * resolved (email clients support neither `<style>` well nor `var()`), and a plain-text body. The subject is the
 * `<title>` it sets in `<svelte:head>`. Its styles are inlined only if it, and each component it renders, is compiled
 * with `css="injected"`, as tiny's Vite plugin compiles those in `src/tiny/emails`.
 */
export const renderEmail = async <Props extends Record<string, Any>>(
  component: Component<Props>,
  props: Props,
): Promise<RenderedEmail> => {
  // `render`'s overloads, conditional on the props, don't resolve for a generic component
  const { head, body } = await render(component as Component<Any>, { props });
  const parsed = { head: parse(head), body: parse(body) };
  const html = toHTML(parsed.body);

  // `text` indents the head's and body's lines to their place: whitespace HTML ignores, but for a `<pre>`'s
  const document = text`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        ${toHTML(parsed.head)}
      </head>
      <body style="margin: 0; padding: 0;">
        ${html}
      </body>
    </html>
  `;

  return {
    subject: toSubject(parsed.head),
    html: juice(document),
    text: toText(html),
  };
};

/** An email to deliver: who it's to, and what `renderEmail` made of it. What the app's `deliverEmail` is given. */
export type OutgoingEmail = RenderedEmail & {
  /** The address, or addresses, it's to. */
  to: string | string[];
};

/** The props of the app's email `name`, as its `sample`'s. */
type EmailProps<N extends keyof Tiny.Emails> = Tiny.Emails[N] extends { sample: infer P } ? P : never;

/** What `sendEmail()` sends: which of the app's emails, with what props, and who to. */
export type SendEmailOptions<N extends keyof Tiny.Emails & string = keyof Tiny.Emails & string> = {
  /** The email's name, its key in `src/tiny/emails.ts`. */
  name: N;
  /** The props it's rendered with, checked against its component's. */
  props: EmailProps<N>;
  /** The address, or addresses, it's to. */
  to: string | string[];
};

/** An address at `example.com`, bare or in `Name <address>`: reserved for examples, such as a user for trying the app. */
const EXAMPLE_ADDRESS = /@example\.com\s*>?\s*$/i;

/** Logs an email that isn't sent, and why: in dev, with what it says. */
const logUnsent = (name: string, email: OutgoingEmail, reason: string) => {
  logLine(`[tiny] ${name} to ${[email.to].flat().join(', ')}, not sent: ${reason}\n`);
  if (dev) {
    console.log(`${email.subject}\n\n${email.text}\n`);
  }
};

/** Why an email can't be sent without a `deliverEmail`: `deliverWithResend()` is `undefined` without its settings. */
const NO_DELIVER_EMAIL =
  'deliverEmail in src/tiny/server.ts is missing or undefined. ' +
  'If it is exported, check that the environment variables it needs are set, such as RESEND_API_KEY and EMAIL_FROM';

/**
 * Renders the app's email `name` with `props`, and delivers it to `to` with the app's `deliverEmail`, exported from its
 * `src/tiny/server.ts`. Rejects if that throws. Without one, logs the email in dev, and rejects in production. Never
 * delivers to an address at `example.com`: logs that instead.
 */
export const sendEmail = async <N extends keyof Tiny.Emails & string>({ name, props, to }: SendEmailOptions<N>) => {
  const definition = (getEmails() as Record<string, { component: Component<Any> } | undefined>)[name];
  if (!definition) {
    throw new Error(`[tiny] There's no email named ${name} in src/tiny/emails.ts`);
  }
  const rendered = await renderEmail(definition.component, props as Record<string, Any>);
  const addresses = [to].flat();
  const examples = addresses.filter((address) => EXAMPLE_ADDRESS.test(address));
  if (examples.length > 0) {
    logUnsent(name, { to: examples, ...rendered }, 'nothing is sent to @example.com');
  }
  const others = addresses.filter((address) => !examples.includes(address));
  if (examples.length > 0 && others.length === 0) {
    return;
  }
  const email = { to: examples.length > 0 ? others : to, ...rendered };
  const deliver = getHooks().deliverEmail;
  if (deliver) {
    await deliver(email);
  } else if (dev) {
    logUnsent(name, email, NO_DELIVER_EMAIL);
  } else {
    throw new Error(`[tiny] Can't send ${name}: ${NO_DELIVER_EMAIL}`);
  }
};
